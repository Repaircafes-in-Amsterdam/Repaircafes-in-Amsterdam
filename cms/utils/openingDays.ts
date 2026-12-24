import type { Holiday } from "@/app/types";
import findHoliday from "@/app/utils/findHoliday";
import { getOccurrences } from "@/app/utils/recurrenceRules";
import holidays from "@/data/data/holidays-data.json";
import ramadan from "@/data/data/ramadan-data.json";
import schoolHolidays from "@/data/data/school-holidays-data.json";
import type { Cafe } from "../payload-types";
import { toDay } from "./today";

type Schedule = Pick<
  Partial<Cafe>,
  | "openingTimes"
  | "closedDuring"
  | "closedPeriods"
  | "extraDates"
  | "startDate"
  | "endDate"
>;
type ClosedPeriod = NonNullable<Cafe["closedPeriods"]>[number];

const NEW_YEARS_EVE = "12-31";

const schoolHoliday = (name: string): Holiday[] =>
  schoolHolidays.filter((holiday) => holiday.name === name);

const CLOSED_DURING: Record<
  keyof NonNullable<Cafe["closedDuring"]>,
  Holiday[]
> = {
  autumnHolidays: schoolHoliday("Herfstvakantie"),
  christmasHolidays: schoolHoliday("Kerstvakantie"),
  springHolidays: schoolHoliday("Voorjaarsvakantie"),
  mayHolidays: schoolHoliday("Meivakantie"),
  summerHolidays: schoolHoliday("Zomervakantie"),
  ramadan,
};

// The part of a day after the year. Days like 2027-01-05 can be compared as text.
const monthAndDay = (day: string) => day.slice(5);

function isInPeriod(
  date: Temporal.PlainDate,
  { from, until, yearly }: ClosedPeriod,
): boolean {
  // Drafts can have rows that aren't filled in yet
  if (!from) return false;
  const day = date.toString();
  const first = toDay(from).toString();
  const last = until ? toDay(until).toString() : first;
  if (!yearly) return day >= first && day <= last;

  const afterStart = monthAndDay(day) >= monthAndDay(first);
  const beforeEnd = monthAndDay(day) <= monthAndDay(last);
  // From December until January covers both the end and the start of the year
  return monthAndDay(first) > monthAndDay(last)
    ? afterStart || beforeEnd
    : afterStart && beforeEnd;
}

export function isClosedOn(
  date: Temporal.PlainDate,
  { closedDuring, closedPeriods }: Schedule,
): boolean {
  // Always closed on these, like it says in the admin
  if (monthAndDay(date.toString()) === NEW_YEARS_EVE) return true;
  if (findHoliday(date, holidays)) return true;

  if (closedPeriods?.some((period) => isInPeriod(date, period))) return true;
  return Object.entries(CLOSED_DURING).some(
    ([name, periods]) =>
      closedDuring?.[name as keyof typeof CLOSED_DURING] &&
      findHoliday(date, periods),
  );
}

/** The days a Repair Café is open, from the first up to and including the last day. */
export function getOpeningDays(
  cafe: Schedule,
  firstDay: Temporal.PlainDate,
  lastDay: Temporal.PlainDate,
): Temporal.PlainDate[] {
  const isInRange = (date: Temporal.PlainDate) =>
    Temporal.PlainDate.compare(date, firstDay) >= 0 &&
    Temporal.PlainDate.compare(date, lastDay) <= 0;
  const isActive = (date: Temporal.PlainDate) =>
    (!cafe.startDate ||
      Temporal.PlainDate.compare(date, toDay(cafe.startDate)) >= 0) &&
    (!cafe.endDate ||
      Temporal.PlainDate.compare(date, toDay(cafe.endDate)) <= 0);

  const regular = (cafe.openingTimes ?? [])
    .flatMap(({ rrule }) => getOccurrences(rrule, firstDay, lastDay))
    .filter((date) => !isClosedOn(date, cafe));
  // Extra dates win from closures
  const extra = (cafe.extraDates ?? [])
    .filter(({ date }) => date)
    .map(({ date }) => toDay(date))
    .filter(isInRange);

  const days = [...regular, ...extra].filter(isActive).map(String);
  return [...new Set(days)].sort().map((day) => Temporal.PlainDate.from(day));
}
