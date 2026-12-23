import { useLocale } from "next-intl";
import getOpeningTimes, { WithOpeningTimes } from "@/app/utils/getOpeningTimes";

/** Shows the opening times with one line per time range. */
export default function OpeningTimes({ rc }: { rc: WithOpeningTimes }) {
  const locale = useLocale();
  return getOpeningTimes(rc, locale).map(({ days, time }, index) => (
    <div key={index}>
      {days} <span className="whitespace-nowrap">{time}</span>
    </div>
  ));
}
