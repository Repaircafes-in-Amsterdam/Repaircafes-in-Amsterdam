import getTimeRange from "@/app/utils/getTimeRange";
import { findRRuleProblem } from "../fields/rrule";
import { getOpenings } from "./openingDays";
import { formatDay } from "./today";

export const MONTHS_AHEAD = 12;

type Schedule = Parameters<typeof getOpenings>[0];

export type PreviewedOpening = {
  /** Like "dinsdag 5 januari 2027" */
  day: string;
  /** Like "di 5 jan" */
  shortDay: string;
  /** Like "10:00 - 12:00" */
  time: string;
  /** It would be open, but isn't because of this. Always in Dutch, see getOpenings. */
  closedCause?: string;
  isExtra: boolean;
};

export type OpeningsPreview = {
  openings: PreviewedOpening[];
  /** Some opening times are left out, since their rule isn't right (yet) */
  hasInvalidRule: boolean;
};

// A list without rows is a number in the form of the admin
const toRows = <Row>(rows: Row[] | null | undefined): Row[] =>
  Array.isArray(rows) ? rows : [];

/**
 * When a Repair Café is open in the next months, and when it would be but is closed. Can handle what's
 * being typed in the admin, so also rows that aren't filled in or right yet.
 */
export function previewOpenings(
  cafe: Schedule,
  language: string,
  today: Temporal.PlainDate,
): OpeningsPreview {
  const filledIn = toRows(cafe.openingTimes)
    // It becomes upper case when it's saved
    .map((row) => ({ ...row, rrule: row.rrule?.trim().toUpperCase() }))
    .filter(({ rrule }) => rrule);
  const openingTimes = filledIn.filter(({ rrule }) => !findRRuleProblem(rrule));

  const locale = language === "nl" ? "nl" : "en-GB";
  const openings = getOpenings(
    {
      ...cafe,
      openingTimes,
      closedPeriods: toRows(cafe.closedPeriods),
      extraDates: toRows(cafe.extraDates),
    },
    today,
    today.add({ months: MONTHS_AHEAD }),
  );

  return {
    openings: openings
      .sort(
        (a, b) =>
          Temporal.PlainDate.compare(a.date, b.date) ||
          (a.startTime ?? "").localeCompare(b.startTime ?? ""),
      )
      .map(({ date, startTime, endTime, closedCause, isExtra }) => ({
        day: formatDay(date, locale, { weekday: "long" }),
        shortDay: formatDay(date, locale, {
          weekday: "short",
          month: "short",
          year: undefined,
        }),
        time: getTimeRange({ startTime, endTime }),
        closedCause,
        isExtra,
      })),
    hasInvalidRule: openingTimes.length < filledIn.length,
  };
}
