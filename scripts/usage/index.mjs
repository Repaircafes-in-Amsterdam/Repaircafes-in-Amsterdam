// Shows how much we use of the free plans of Vercel and Neon:
//   npm run usage
//
// It only reads. Log in once with `npx vercel@69 login`, and see .env.local.example for Neon.
// The limits of Neon are in utils.mjs, from https://neon.com/docs/introduction/plans
import { execFile } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";
import * as u from "./utils.mjs";

const VERCEL_TEAM = "repaircafes-in-amsterdam";
const TIMEOUT = 60_000;
const ICONS = { ok: "🟢", watch: "🟠", act: "🔴" };

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const formatPercent = (value, limit) => {
  const percent = (value / limit) * 100;
  return percent > 0 && percent < 1 ? "<1%" : `${Math.round(percent)}%`;
};

async function getVercelUsage(...options) {
  try {
    const { stdout } = await promisify(execFile)(
      "npx",
      [
        ...["--yes", "vercel@69", "billing", "usage", "--json"],
        ...["--scope", VERCEL_TEAM, ...options],
      ],
      { timeout: TIMEOUT },
    );
    return JSON.parse(stdout);
  } catch (error) {
    throw new Error(
      `Vercel's CLI failed, are you logged in? (npx vercel@69 login)\n${error.stderr || error.message}`,
    );
  }
}

async function getNeon(path, key) {
  const response = await fetch(`https://console.neon.tech/api/v2${path}`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`Neon answered ${response.status}`);
  return response.json();
}

async function checkVercel() {
  const [month, week] = await Promise.all([
    getVercelUsage(),
    getVercelUsage("--since", "7d"),
  ]);
  const notes = [];
  if (month.plan !== "hobby")
    notes.push(`The plan is "${month.plan}", not the free one.`);
  if (u.isDurationUnknown(month))
    notes.push(
      "The CPU and memory of functions aren't counted, because Fluid compute is off. The limit is then 100 GB-hours of function duration, which only the dashboard shows: https://vercel.com/repaircafes-in-amsterdam/~/usage",
    );
  return {
    title: "Vercel (last 30 days, expected: at the pace of the last 7 days)",
    rows: u.getVercelRows(month, week),
    notes,
  };
}

async function checkNeon(name, key, id) {
  const [{ project }, { branches }] = await Promise.all([
    getNeon(`/projects/${id}`, key),
    getNeon(`/projects/${id}/branches`, key),
  ]);
  const day = (date) => date.slice(0, 10);
  return {
    title: `Neon ${name} (${day(project.consumption_period_start)} until ${day(project.consumption_period_end)}, expected: a month at this pace)`,
    rows: u.getNeonRows(project, branches, Date.now()),
    notes: [],
  };
}

function print({ title, rows, notes }) {
  console.log(`\n${title}`);
  for (const row of rows) {
    const { name, used, limit, unit, expected } = row;
    console.log(
      [
        `  ${ICONS[u.getLevel(row)]} ${name.padEnd(21)}`,
        formatPercent(used, limit).padStart(5),
        expected === undefined
          ? "".padEnd(16)
          : `  expected ${formatPercent(expected, limit).padStart(5)}`,
        `  ${number.format(used)} of ${number.format(limit)} ${unit}`,
      ].join(""),
    );
  }
  for (const note of notes) console.log(`  ⚠️  ${note}`);
}

// Doesn't replace variables that are already set
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
const { env } = process;

const checks = [["Vercel", checkVercel()]];
for (const name of ["production", "test"]) {
  const key = env[`NEON_${name.toUpperCase()}_API_KEY`];
  const id = env[`NEON_${name.toUpperCase()}_PROJECT_ID`];
  if (key && id) checks.push([`Neon ${name}`, checkNeon(name, key, id)]);
  else if (name === "production" || key || id)
    checks.push([
      `Neon ${name}`,
      Promise.reject(
        new Error("Missing its key or id, see .env.local.example"),
      ),
    ]);
}

// One that fails shouldn't hide the others
const results = await Promise.allSettled(checks.map(([, check]) => check));
results.forEach((result, i) => {
  if (result.status === "fulfilled") return print(result.value);
  console.log(`\n${checks[i][0]}\n  ❌ ${result.reason.message.trim()}`);
  process.exitCode = 1;
});
console.log(
  `\n🟠 from ${u.WATCH}% and 🔴 from ${u.ACT}%, of what's used or expected.`,
);
