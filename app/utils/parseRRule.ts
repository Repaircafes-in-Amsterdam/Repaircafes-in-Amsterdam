import groupBy from "lodash/groupBy.js";

const WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const SUPPORTED_PARTS = ["FREQ", "INTERVAL", "BYDAY", "BYSETPOS"];
const LAST = -1;

export type RRuleDay = {
  weekday: number; // From 1 (Monday) to 7 (Sunday)
  positions: number[]; // Which ones of the month, -1 is the last. Empty for weekly rules
};

export type ParsedRRule = {
  frequency: "weekly" | "biweekly" | "monthly";
  days: RRuleDay[];
};

const isPosition = (position: number) =>
  position === LAST ||
  (Number.isInteger(position) && position >= 1 && position <= 5);

// The last one comes after the others
const comparePositions = (a: number, b: number) =>
  (a === LAST ? Infinity : a) < (b === LAST ? Infinity : b) ? -1 : 1;

const unique = <T>(items: T[]) => [...new Set(items)];

/** Combines the positions per weekday, in the order of the month, so "1e woensdag en laatste maandag". */
export function mergeDays(days: RRuleDay[]): RRuleDay[] {
  return Object.values(groupBy(days, "weekday"))
    .map((sameDays) => ({
      weekday: sameDays[0].weekday,
      positions: unique(sameDays.flatMap(({ positions }) => positions)).sort(
        comparePositions,
      ),
    }))
    .sort((a, b) =>
      a.positions[0] === b.positions[0]
        ? a.weekday - b.weekday
        : comparePositions(a.positions[0], b.positions[0]),
    );
}

/**
 * Turns a repeat rule into the days it's about. Rules that mean the same give the same result, like
 * BYDAY=2SA and BYSETPOS=2;BYDAY=SA.
 * Undefined for everything we can't describe, so a rule is never described incorrectly.
 */
export default function parseRRule(rrule: string): ParsedRRule | undefined {
  const entries = rrule.split(";").map((part) => part.split("="));
  const parts = new Map(entries.map(([name, value]) => [name, value]));
  if (
    parts.size !== entries.length ||
    entries.some(
      (entry) =>
        entry.length !== 2 || !entry[1] || !SUPPORTED_PARTS.includes(entry[0]),
    )
  )
    return undefined;

  const interval = parts.get("INTERVAL") ?? "1";
  const setPositions = parts.get("BYSETPOS")?.split(",").map(Number);
  const byDay = (parts.get("BYDAY") ?? "").split(",").map((value) => {
    const [, position, day] = value.match(/^([+-]?\d+)?([A-Z]{2})$/) ?? [];
    return {
      weekday: WEEKDAYS.indexOf(day) + 1,
      position: position === undefined ? undefined : Number(position),
    };
  });
  if (byDay.some(({ weekday }) => weekday === 0)) return undefined;
  const weekdays = unique(byDay.map(({ weekday }) => weekday)).sort();
  const hasPositions = byDay.some(({ position }) => position !== undefined);

  if (parts.get("FREQ") === "WEEKLY") {
    if (hasPositions || setPositions || !["1", "2"].includes(interval))
      return undefined;
    return {
      frequency: interval === "1" ? "weekly" : "biweekly",
      days: weekdays.map((weekday) => ({ weekday, positions: [] })),
    };
  }

  if (parts.get("FREQ") === "MONTHLY" && interval === "1") {
    // With several weekdays BYSETPOS counts them together, like the first Monday or Tuesday
    if (setPositions && (hasPositions || weekdays.length > 1)) return undefined;

    const days = byDay.map(({ weekday, position }) => ({
      weekday,
      // NaN isn't a valid position: without one it's every week
      positions: setPositions ?? [position ?? NaN],
    }));
    if (!days.every(({ positions }) => positions.every(isPosition)))
      return undefined;
    return { frequency: "monthly", days: mergeDays(days) };
  }

  return undefined;
}
