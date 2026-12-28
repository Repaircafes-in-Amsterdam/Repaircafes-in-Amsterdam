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

export type ClosedDuring = keyof NonNullable<Cafe["closedDuring"]>;

const CLOSED_DURING: Record<ClosedDuring, Holiday[]> = {
  autumnHolidays: schoolHoliday("Herfstvakantie"),
  christmasHolidays: schoolHoliday("Kerstvakantie"),
  springHolidays: schoolHoliday("Voorjaarsvakantie"),
  mayHolidays: schoolHoliday("Meivakantie"),
  summerHolidays: schoolHoliday("Zomervakantie"),
  ramadan,
};

/** The first one that isn't over yet, so it can have started already. Undefined when we don't have the dates. */
export const getNextClosedDuring = (
  name: ClosedDuring,
  today: Temporal.PlainDate,
): Holiday | undefined =>
  CLOSED_DURING[name].find(({ endDate }) => endDate >= today.toString());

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

function describePeriod({ from, until, yearly }: ClosedPeriod): string {
  const format = (value: string) => {
    const day = toDay(value).toString();
    return yearly ? monthAndDay(day) : day;
  };
  const days = until ? `${format(from)} t/m ${format(until)}` : format(from);
  return yearly ? `${days} (elk jaar)` : days;
}

/** Why it's closed that day, only shown on the pages for coordinators. Undefined when it's open. */
function getClosedCause(
  date: Temporal.PlainDate,
  { closedDuring, closedPeriods }: Schedule,
): string | undefined {
  // Always closed on New Year's Eve and public holidays, like it says in the admin
  if (monthAndDay(date.toString()) === NEW_YEARS_EVE)
    return `gesloten op: ${NEW_YEARS_EVE}`;

  const period = closedPeriods?.find((period) => isInPeriod(date, period));
  if (period) return `gesloten op: ${describePeriod(period)}`;

  const holiday = findHoliday(date, holidays);
  if (holiday) return `tijdens vakantie: ${holiday.name}`;

  for (const [name, periods] of Object.entries(CLOSED_DURING)) {
    if (!closedDuring?.[name as ClosedDuring]) continue;
    const found = findHoliday(date, periods);
    if (!found) continue;
    return name === "ramadan"
      ? "tijdens Ramadan"
      : `tijdens schoolvakantie: ${found.name}`;
  }
}

export type Opening = {
  date: Temporal.PlainDate;
  startTime: string;
  endTime: string;
  /** It would be open, but isn't because of this */
  closedCause?: string;
  /** One of the extra dates */
  isExtra: boolean;
};

/**
 * When a Repair Café is open, from the first up to and including the last day. Also has the times when
 * it's closed because of for example a holiday, those have a closedCause.
 */
export function getOpenings(
  cafe: Schedule,
  firstDay: Temporal.PlainDate,
  lastDay: Temporal.PlainDate,
): Opening[] {
  const isInRange = (date: Temporal.PlainDate) =>
    Temporal.PlainDate.compare(date, firstDay) >= 0 &&
    Temporal.PlainDate.compare(date, lastDay) <= 0;
  const isActive = (date: Temporal.PlainDate) =>
    (!cafe.startDate ||
      Temporal.PlainDate.compare(date, toDay(cafe.startDate)) >= 0) &&
    (!cafe.endDate ||
      Temporal.PlainDate.compare(date, toDay(cafe.endDate)) <= 0);

  const openingTimes = cafe.openingTimes ?? [];
  const regular: Opening[] = openingTimes.flatMap(
    ({ rrule, startTime, endTime }) =>
      getOccurrences(rrule, firstDay, lastDay).map((date) => ({
        date,
        startTime,
        endTime,
        closedCause: getClosedCause(date, cafe),
        isExtra: false,
      })),
  );

  // Extra dates win from closures. Without their own times they have those of the first opening time.
  const [first] = openingTimes;
  const extra = (cafe.extraDates ?? [])
    .flatMap(({ date, startTime, endTime }): Opening[] => {
      const times = startTime && endTime ? { startTime, endTime } : first;
      // Drafts can have rows that aren't filled in yet
      if (!date || !times) return [];
      return [
        {
          date: toDay(date),
          startTime: times.startTime,
          endTime: times.endTime,
          isExtra: true,
        },
      ];
    })
    .filter(
      ({ date, startTime, endTime }) =>
        isInRange(date) &&
        // Already open then
        !regular.some(
          (opening) =>
            !opening.closedCause &&
            opening.startTime === startTime &&
            opening.endTime === endTime &&
            opening.date.equals(date),
        ),
    );

  // An extra date with other times, like when it's open longer, replaces the regular times it overlaps
  const isReplaced = (opening: Opening) =>
    !opening.closedCause &&
    extra.some(
      ({ date, startTime, endTime }) =>
        date.equals(opening.date) &&
        startTime < opening.endTime &&
        endTime > opening.startTime,
    );

  return [
    ...regular.filter((opening) => !isReplaced(opening)),
    ...extra,
  ].filter(({ date }) => isActive(date));
}

/** The days a Repair Café is open, from the first up to and including the last day. */
export function getOpeningDays(
  ...args: Parameters<typeof getOpenings>
): Temporal.PlainDate[] {
  const days = getOpenings(...args)
    .filter(({ closedCause }) => !closedCause)
    .map(({ date }) => date.toString());
  return [...new Set(days)].sort().map((day) => Temporal.PlainDate.from(day));
}
