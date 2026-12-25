import type { Cafe } from "../payload-types";
import parseDateRangePart from "./parseDateRangePart";
import type { SheetCafe } from "./types";

type ClosedPeriod = NonNullable<Cafe["closedPeriods"]>[number];

// Any leap year, so that all of February is in it
const LEAP_YEAR = 2028;

const toDate = (day: Temporal.PlainDate) => `${day}T12:00:00.000Z`;

// Without a year, like 08 or 12-24, it's every year
const hasYear = (part: string) => /^\d{4}/.test(part);

/** Turns a range like 2026-08, 07:08 or 12-24:12-31 into its first and last day. */
export function convertClosedRange(range: string): ClosedPeriod {
  const [startPart, endPart = startPart] = range.split(":");
  const start = parseDateRangePart(startPart, LEAP_YEAR)?.start;
  const end = parseDateRangePart(endPart, LEAP_YEAR)?.end;
  if (!start || !end || hasYear(startPart) !== hasYear(endPart))
    throw new Error(`Can't convert the closed range ${range}`);

  const yearly = !hasYear(startPart);
  // From December until January
  const crossesNewYear = yearly && Temporal.PlainDate.compare(start, end) > 0;
  return {
    from: toDate(crossesNewYear ? start.subtract({ years: 1 }) : start),
    until: start.equals(end) ? null : toDate(end),
    yearly,
  };
}

/**
 * Turns the opening times and closures of the spreadsheet into those of the CMS. The website used to
 * search the Dutch text for the holidays, so this does the same.
 */
export default function convertSchedule({
  rrule,
  startTime,
  endTime,
  closed,
  closedRanges,
  exceptions,
}: Pick<
  SheetCafe,
  "rrule" | "startTime" | "endTime" | "closed" | "closedRanges" | "exceptions"
>): Pick<
  Cafe,
  "openingTimes" | "closedDuring" | "closedPeriods" | "extraDates"
> {
  const text = closed.nl.toLowerCase();
  const mentions = (holiday: string) =>
    text.includes("schoolvakantie") || text.includes(holiday);

  return {
    openingTimes: rrule.map((rule, index) => ({
      rrule: rule,
      startTime: startTime[index] || startTime[0],
      endTime: endTime[index] || endTime[0],
    })),
    closedDuring: {
      autumnHolidays: mentions("herfstvakantie"),
      christmasHolidays: mentions("kerstvakantie"),
      springHolidays: mentions("voorjaarsvakantie"),
      mayHolidays: mentions("meivakantie"),
      summerHolidays: mentions("zomervakantie"),
      ramadan: text.includes("ramadan"),
    },
    closedPeriods: closedRanges.map(convertClosedRange),
    extraDates: exceptions.map((day) => ({
      date: toDate(Temporal.PlainDate.from(day)),
    })),
  };
}
