import type { CafeOccurrence } from "./getCafeOccurrences";

export const OUTSIDE_OFFICE_HOURS_BUCKET_IDS = [
  "daytime",
  "weekendOrEvening",
  "both",
] as const;

export type OutsideOfficeHoursBucket =
  (typeof OUTSIDE_OFFICE_HOURS_BUCKET_IDS)[number];

/** Whether it's open in the weekend or evening, like the filter on the homepage. */
export default function classifyOutsideOfficeHours(
  occurrences: CafeOccurrence[],
): OutsideOfficeHoursBucket {
  const hasOfficeHours = occurrences.some(
    (occurrence) => occurrence.duringOfficeHours,
  );
  const hasOutsideOfficeHours = occurrences.some(
    (occurrence) => !occurrence.duringOfficeHours,
  );

  if (!hasOutsideOfficeHours) {
    return "daytime";
  }

  return hasOfficeHours ? "both" : "weekendOrEvening";
}
