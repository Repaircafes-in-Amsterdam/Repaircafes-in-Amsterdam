import type { Cafe } from "../payload-types";
import { toDay } from "./today";

/** Whether a day is between the start and end date, including those days. */
export default function isActive(
  { startDate, endDate }: Pick<Cafe, "startDate" | "endDate">,
  day: Temporal.PlainDate,
): boolean {
  const { compare } = Temporal.PlainDate;
  if (startDate && compare(day, toDay(startDate)) < 0) return false;
  if (endDate && compare(day, toDay(endDate)) > 0) return false;
  return true;
}
