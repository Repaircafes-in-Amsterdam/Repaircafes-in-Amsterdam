// Import this from ./recurrence in the website. That keeps rrule-temporal, which is large (about 65 kB
// gzipped, it includes a Temporal polyfill), out of the browser. The CMS uses this file directly, since
// Payload's commands run outside of Next.js, where `server-only` doesn't exist.
import { RRuleTemporal } from "rrule-temporal";

function createRule(rrule: string, firstDay: Temporal.PlainDate) {
  return new RRuleTemporal({
    rruleString: rrule,
    // The rules are about days, so UTC is used to stay clear of daylight saving time.
    dtstart: firstDay.toZonedDateTime("UTC"),
  });
}

// The days on which a repeat rule takes place, from the first up to and including the last day.
// The rules have no start date of their own, so they start on the first day.
export function getOccurrences(
  rrule: string,
  firstDay: Temporal.PlainDate,
  lastDay: Temporal.PlainDate,
): Temporal.PlainDate[] {
  return createRule(rrule, firstDay)
    .between(
      firstDay.toZonedDateTime("UTC"),
      lastDay.toZonedDateTime("UTC"),
      true,
    )
    .map((occurrence) => occurrence.toPlainDate());
}

// The parts of a repeat rule. Throws when it's not a valid rule.
export function parseRule(rrule: string) {
  const anyDay = Temporal.PlainDate.from("2025-01-01");
  return createRule(rrule, anyDay).options();
}

// The BYDAY part of a repeat rule, like ["MO"] or ["1WE", "-1SA"].
export function getRuleWeekdays(rrule: string): string[] {
  return parseRule(rrule).byDay ?? [];
}
