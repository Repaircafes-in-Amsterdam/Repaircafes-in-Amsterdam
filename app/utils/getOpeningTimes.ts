import groupBy from "lodash/groupBy";
import { OpeningTimesRC } from "@/app/types";
import describeRRules, { OpeningDaysTranslator } from "./describeRRules";
import getTimeRange from "./getTimeRange";

/**
 * The days per time range, like { days: "Elke dinsdag", time: "10:00 - 12:00" }.
 * The days are empty when there's a rule we can't describe yet.
 */
export default function getOpeningTimes(
  rc: OpeningTimesRC,
  t: OpeningDaysTranslator,
  locale: string,
) {
  const rules = rc.openingTimes.map((openingTime) => ({
    rrule: openingTime.rrule,
    time: getTimeRange(openingTime),
  }));
  return Object.entries(groupBy(rules, "time")).map(([time, sameTime]) => ({
    days:
      describeRRules(
        sameTime.map(({ rrule }) => rrule),
        t,
        locale,
      ) ?? "",
    time,
  }));
}
