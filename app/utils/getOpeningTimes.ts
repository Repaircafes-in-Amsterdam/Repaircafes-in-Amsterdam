import { OpeningTimesRC } from "@/app/types";
import describeRRule, { OpeningDaysTranslator } from "./describeRRule";

/**
 * The days and time range per rrule, like { days: "Elke dinsdag", time: "10:00 - 12:00" }.
 * The days are empty for a rule we can't describe yet.
 */
export default function getOpeningTimes(
  rc: OpeningTimesRC,
  t: OpeningDaysTranslator,
  locale: string,
) {
  return rc.rrule.map((rrule, index) => ({
    days: describeRRule(rrule, t, locale) ?? "",
    time: `${rc.startTime[index] || rc.startTime[0]} - ${rc.endTime[index] || rc.endTime[0]}`,
  }));
}
