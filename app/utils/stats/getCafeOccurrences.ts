import type { RC } from "@/app/types";
import isEvening from "../isEvening";
import { getOccurrences } from "../recurrence";

export type CafeOccurrence = {
  date: Temporal.PlainDate;
  duringOfficeHours: boolean;
};

const SAMPLE_START = Temporal.PlainDate.from("2025-01-01");
const SAMPLE_END = Temporal.PlainDate.from("2026-01-01");

function isDateDuringOfficeHours(date: Temporal.PlainDate, endTime: string) {
  return date.dayOfWeek <= 5 && !isEvening(endTime);
}

function dedupeOccurrences<T extends { date: Temporal.PlainDate }>(
  occurrences: T[],
): T[] {
  return Array.from(
    new Map(
      occurrences.map((occurrence) => [occurrence.date.toString(), occurrence]),
    ).values(),
  ).sort((left, right) => Temporal.PlainDate.compare(left.date, right.date));
}

export function getOccurrenceDates(rrules: string[]): Temporal.PlainDate[] {
  return dedupeOccurrences(
    rrules.flatMap((rrule) =>
      getOccurrences(rrule, SAMPLE_START, SAMPLE_END).map((date) => ({ date })),
    ),
  ).map((occurrence) => occurrence.date);
}

export default function getCafeOccurrences(cafe: RC): CafeOccurrence[] {
  return dedupeOccurrences(
    cafe.rrule.flatMap((rrule, index) => {
      const endTime = cafe.endTime[index] || cafe.endTime[0];

      return getOccurrences(rrule, SAMPLE_START, SAMPLE_END).map((date) => ({
        date,
        duringOfficeHours: isDateDuringOfficeHours(date, endTime),
      }));
    }),
  );
}
