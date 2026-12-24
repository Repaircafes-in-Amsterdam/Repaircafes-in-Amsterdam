import { OpeningTimesRC } from "@/app/types";
import { OpeningDaysTranslator } from "./describeRRules";
import getOpeningTimes from "./getOpeningTimes";
import joinSentences from "./joinSentences";

/** The opening times as one sentence, like "Elke dinsdag 10:30 - 12:00 en elke zaterdag 14:00 - 16:00". See OpeningTimes for showing them on a page. */
export default function getOpeningTimesText(
  rc: OpeningTimesRC,
  t: OpeningDaysTranslator,
  locale: string,
) {
  const texts = getOpeningTimes(rc, t, locale).map(({ days, time }) =>
    `${days} ${time}`.trim(),
  );
  return joinSentences(texts, locale);
}
