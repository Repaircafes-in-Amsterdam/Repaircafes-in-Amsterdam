import { Holiday } from "@/app/types";

export default function findHoliday(
  date: Temporal.PlainDate,
  holidays: Holiday[],
): Holiday | undefined {
  // Dates written as YYYY-MM-DD can be compared as text. The end date is part of the holiday.
  const day = date.toString();
  return holidays.find(
    (holiday) => day >= holiday.startDate && day <= holiday.endDate,
  );
}
