import parseRRule from "@/app/utils/parseRRule";

// This runs in the browser too, where Temporal isn't always available

export const WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
/** The 1st until 4th one of the month, and the last one */
export const POSITIONS = [1, 2, 3, 4, -1];

/** What can be filled in without knowing about RRules. The parts can be missing while filling it in. */
export type SimpleRule = {
  frequency: "weekly" | "monthly";
  /** Like TU */
  weekday?: string;
  /** Which ones of the month, see POSITIONS. Empty for weekly rules. */
  positions: number[];
};

const isSimple = (positions: number[]) =>
  positions.every((position) => POSITIONS.includes(position));

const sortPositions = (positions: number[]) =>
  POSITIONS.filter((position) => positions.includes(position));

/** Rules that formatSimpleRule makes of something that isn't completely filled in */
function parseIncomplete(rrule: string): SimpleRule | undefined {
  if (!rrule || rrule === "FREQ=WEEKLY")
    return { frequency: "weekly", positions: [] };

  const [, weekday, positions] =
    rrule.match(/^FREQ=MONTHLY(?:;BYDAY=([A-Z]{2})|;BYSETPOS=([\d,-]+))?$/) ??
    [];
  if (!rrule.startsWith("FREQ=MONTHLY")) return;
  if (weekday)
    return WEEKDAYS.includes(weekday)
      ? { frequency: "monthly", weekday, positions: [] }
      : undefined;
  if (positions) {
    const numbers = positions.split(",").map(Number);
    return isSimple(numbers)
      ? { frequency: "monthly", positions: sortPositions(numbers) }
      : undefined;
  }
  return rrule === "FREQ=MONTHLY"
    ? { frequency: "monthly", positions: [] }
    : undefined;
}

/** Undefined for rules that need more than one weekday or something else that isn't possible in a SimpleRule. */
export function parseSimpleRule(
  value: string | null | undefined,
): SimpleRule | undefined {
  // It becomes upper case when it's saved
  const rrule = value?.trim().toUpperCase() ?? "";
  const incomplete = parseIncomplete(rrule);
  if (incomplete) return incomplete;

  const rule = parseRRule(rrule);
  if (!rule || rule.frequency === "biweekly" || rule.days.length !== 1) return;
  const [{ weekday, positions }] = rule.days;
  if (!isSimple(positions)) return;
  return {
    frequency: rule.frequency,
    weekday: WEEKDAYS[weekday - 1],
    positions: sortPositions(positions),
  };
}

/** The reverse of parseSimpleRule. When something is missing the result is refused, see findRRuleProblem. */
export function formatSimpleRule({
  frequency,
  weekday,
  positions,
}: SimpleRule): string {
  if (frequency === "weekly")
    return weekday ? `FREQ=WEEKLY;BYDAY=${weekday}` : "FREQ=WEEKLY";

  const sorted = sortPositions(positions);
  if (weekday)
    return `FREQ=MONTHLY;BYDAY=${sorted.map((position) => position + weekday).join(",") || weekday}`;
  return sorted.length
    ? `FREQ=MONTHLY;BYSETPOS=${sorted.join(",")}`
    : "FREQ=MONTHLY";
}
