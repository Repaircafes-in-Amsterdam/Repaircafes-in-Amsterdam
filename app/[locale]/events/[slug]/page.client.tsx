"use client";
import { Event } from "@/app/types";
import type { Cafe } from "@/cms/payload-types";
import BasePage from "@/app/components/BasePage";
import getEvents from "@/app/actions/getEvents";
import DetailsSection from "@/app/components/DetailsSection";
import OpeningTimes from "@/app/components/OpeningTimes";
import classes from "@/app/utils/classes";
import getTimeRange from "@/app/utils/getTimeRange";
import LoadMore from "@/app/components/LoadMore";
import { useState } from "react";
import { useTranslations } from "next-intl";

export default function EventsClient({
  rc,
  initialEvents,
  numMonths,
  locale,
}: {
  rc: Cafe;
  initialEvents: Event[];
  numMonths: number;
  locale: string;
}) {
  const [offset, setOffset] = useState(numMonths);
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const t = useTranslations("cafe-events");
  const { closedText } = rc;
  const rrules = rc.openingTimes.map(({ rrule }) => rrule);

  const loadMore = async () => {
    const additionalEvents = await getEvents({
      slug: rc.slug,
      monthsOffset: offset,
      numMonths: numMonths,
      debug: true,
      locale,
    });
    setEvents([...events, ...additionalEvents]);
    setOffset(offset + numMonths);
  };

  return (
    <BasePage title={rc.name}>
      <div className="flex grow flex-col gap-2 overflow-y-auto px-3 pb-3">
        <DetailsSection title={t("open")}>
          <OpeningTimes rc={rc} />
        </DetailsSection>
        {rrules.length > 0 && (
          <DetailsSection
            title={t("rrule")}
            infoLink="https://medium.com/@edouard.courty/the-best-way-to-programmatically-handle-recurrence-11e9b489b27d"
            className="break-all"
          >
            {rrules.length < 2 ? (
              rrules
            ) : (
              <ul className="list-outside list-disc space-y-1 pl-4">
                {rrules.map((rrule) => (
                  <li key={rrule}>{rrule}</li>
                ))}
              </ul>
            )}
          </DetailsSection>
        )}
        {closedText && (
          <DetailsSection title={t("closed")}>{closedText}</DetailsSection>
        )}
        <DetailsSection title={t("next")}>
          <ul className="list-outside space-y-1 pl-4">
            {events.map((event) => {
              const { dateString, date, closedCause, exceptionCause } = event;
              return (
                <li
                  key={date + (exceptionCause ? "-exception" : "")}
                  className="list-disc"
                >
                  <strong
                    className={classes(
                      "font-medium",
                      closedCause && "line-through",
                    )}
                  >
                    {dateString} {date.slice(0, 4)} {getTimeRange(event)}
                  </strong>
                  {closedCause && <p>{t("closedCause", { closedCause })}</p>}
                  {exceptionCause && (
                    <p>{t("exceptionCause", { exceptionCause })}</p>
                  )}
                </li>
              );
            })}
          </ul>
          <LoadMore loadMore={loadMore} />
        </DetailsSection>
      </div>
    </BasePage>
  );
}
