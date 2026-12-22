// rrule-temporal is large (about 65 kB gzipped, it includes a Temporal polyfill), so it should never
// end up in the browser. It's only used in this file, and `server-only` makes the build fail when a
// client component imports it.
import "server-only";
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

// The BYDAY part of a repeat rule, like ["MO"] or ["1WE", "-1SA"].
export function getRuleWeekdays(rrule: string): string[] {
  const anyDay = Temporal.PlainDate.from("2025-01-01");
  return createRule(rrule, anyDay).options().byDay ?? [];
}
