import { useLocale, useTranslations } from "next-intl";
import { OpeningTimesRC } from "@/app/types";
import getOpeningTimes from "@/app/utils/getOpeningTimes";

/** Shows the opening times with one line per time range. */
export default function OpeningTimes({ rc }: { rc: OpeningTimesRC }) {
  const locale = useLocale();
  const t = useTranslations("openingDays");
  return getOpeningTimes(rc, t, locale).map(({ days, time }, index) => (
    <div key={index}>
      {days} <span className="whitespace-nowrap">{time}</span>
    </div>
  ));
}
