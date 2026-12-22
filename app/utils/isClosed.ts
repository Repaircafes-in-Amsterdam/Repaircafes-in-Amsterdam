import { RC, Event } from "@/app/types";
import holidaysData from "@/data/data/holidays-data.json";
import schoolHolidaysData from "@/data/data/school-holidays-data.json";
import ramadanData from "@/data/data/ramadan-data.json";
import findHoliday from "./findHoliday";
import isDateInRange from "./isDateInRange";

const hardcodedClosedRanges = ["12-31"];

// TODO Translate isClosed reasons?
export default function isClosed(event: Event, rc: RC) {
  const closed = rc.closed.nl.toLowerCase();
  const date = Temporal.PlainDate.from(event.date);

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
