const DAY = 24 * 60 * 60 * 1000;
const MONTH_DAYS = 30;
// With less than this the expected use says more about chance than about the month
const MIN_DAYS = 2;

const DURATION_METRICS = new Set(["fluid_cpu_duration", "fluid_duration"]);

export const WATCH = 50;
export const ACT = 80;

/** What a month would use at this pace, or undefined when it's too early to tell. */
export function getMonthlyPace(used, days) {
  if (days < MIN_DAYS) return;
  return (used / days) * MONTH_DAYS;
}

/** A row has `used`, `limit`, `unit`, and `expected` when there's a pace. */
export function getLevel({ used, limit, expected = 0 }) {
  const percent = (Math.max(used, expected) / limit) * 100;
  if (percent >= ACT) return "act";
  if (percent >= WATCH) return "watch";
  return "ok";
}

/**
 * Vercel counts the last 30 days, so growth only shows up slowly. That's why the pace is the one of
 * the last week.
 */
export function getVercelRows(month, week) {
  const allowances = isDurationUnknown(month)
    ? month.allowances.filter(({ metric }) => !DURATION_METRICS.has(metric))
    : month.allowances;
  return allowances.map(({ name, metric, used, limit, unit }) => {
    const lastWeek = week.allowances.find((a) => a.metric === metric);
    return {
      name,
      used,
      limit,
      unit,
      expected: lastWeek && getMonthlyPace(lastWeek.used, 7),
    };
  });
}

/**
 * Vercel only counts CPU and memory of functions with Fluid compute. Without it there's another
 * limit, which its CLI doesn't show. Then 0 means "unknown" and not "nothing used".
 */
export function isDurationUnknown({ allowances }) {
  const getUsed = (metric) =>
    allowances.find((a) => a.metric === metric)?.used ?? 0;
  return (
    getUsed("function_invocations") > 0 && getUsed("fluid_cpu_duration") === 0
  );
}

/** Neon counts per project, and starts again at the end of the period. */
export function getNeonRows(project, branches, now) {
  const days = (now - Date.parse(project.consumption_period_start)) / DAY;
  const compute = project.compute_time_seconds / 3600;
  const transfer = project.data_transfer_bytes / 1e9;
  return [
    {
      name: "Compute",
      used: compute,
      limit: 100,
      unit: "CU-hours",
      expected: getMonthlyPace(compute, days),
    },
    {
      name: "Network transfer",
      used: transfer,
      limit: 5,
      unit: "GB",
      expected: getMonthlyPace(transfer, days),
    },
    {
      // The limit is per branch, so the biggest one counts
      name: "Storage",
      used: Math.max(...branches.map((b) => b.logical_size ?? 0)) / 1024 ** 3,
      limit: project.branch_logical_size_limit_bytes / 1024 ** 3,
      unit: "GiB",
    },
  ];
}
