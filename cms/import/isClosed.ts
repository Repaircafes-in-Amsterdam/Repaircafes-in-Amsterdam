// How the website did it with the spreadsheet: by searching the Dutch text. Only used to check that
// the import keeps the opening days.
import holidaysData from "@/data/data/holidays-data.json";
import schoolHolidaysData from "@/data/data/school-holidays-data.json";
import ramadanData from "@/data/data/ramadan-data.json";
import findHoliday from "@/app/utils/findHoliday";
import isDateInRange from "./isDateInRange";
import type { SheetCafe } from "./types";

const hardcodedClosedRanges = ["12-31"];

export default function isClosed(date: Temporal.PlainDate, rc: SheetCafe) {
  const closed = rc.closed.nl.toLowerCase();

  for (const closedRange of hardcodedClosedRanges) {
    if (isDateInRange(date, closedRange)) return "gesloten op: " + closedRange;
  }

  for (const closedRange of rc.closedRanges) {
    if (isDateInRange(date, closedRange)) return "gesloten op: " + closedRange;
  }

  const holiday = findHoliday(date, holidaysData);
  if (holiday) return "tijdens vakantie: " + holiday.name;

  if (closed.includes("schoolvakantie")) {
    const schoolHoliday = findHoliday(date, schoolHolidaysData);
    if (schoolHoliday) return "tijdens schoolvakantie: " + schoolHoliday.name;
  }

  for (const schoolHoliday of schoolHolidaysData) {
    if (
      closed.includes(schoolHoliday.name.toLowerCase()) &&
      findHoliday(date, [schoolHoliday])
    ) {
      return "tijdens schoolvakantie: " + schoolHoliday.name;
    }
  }

  if (closed.includes("ramadan")) {
    if (findHoliday(date, ramadanData)) {
      return "tijdens Ramadan";
    }
  }

  return "";
}
