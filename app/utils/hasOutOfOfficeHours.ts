import { OpeningTimesRC } from "@/app/types";
import isEvening from "./isEvening";
import { getRuleWeekdays } from "./recurrence";

// either on a weekend or after 18:00
export default function hasOutOfOfficeHours(rc: OpeningTimesRC): boolean {
  return rc.openingTimes.some(({ rrule, endTime }) => {
    if (isEvening(endTime)) return true;

    const weekdays = getRuleWeekdays(rrule);
    if (weekdays.length === 0) return true;
    // Weekdays can have a position, like "1SA"
    return weekdays.some((weekday) => /(SA|SU)$/.test(weekday));
  });
}
