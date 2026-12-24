import { OpeningTimesRC } from "@/app/types";
import { OpeningDaysTranslator } from "./describeRRule";
import getOpeningTimes from "./getOpeningTimes";

/** The opening times as one sentence, like "Elke dinsdag 10:30 - 12:00 en elke zaterdag 14:00 - 16:00". See OpeningTimes for showing them on a page. */
export default function getOpeningTimesText(
  rc: OpeningTimesRC,
  t: OpeningDaysTranslator,
  locale: string,
) {
  const parts = getOpeningTimes(rc, t, locale).map(({ days, time }, index) => {
    // Only the first one starts the sentence
    const start =
      index === 0 ? days : days.charAt(0).toLowerCase() + days.slice(1);
    return `${start} ${time}`.trim();
  });
  return new Intl.ListFormat(locale).format(parts);
}
