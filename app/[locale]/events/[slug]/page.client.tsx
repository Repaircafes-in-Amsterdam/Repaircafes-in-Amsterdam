"use client";
import { RC, Event } from "@/app/types";
import BasePage from "@/app/components/BasePage";
import getEvents from "@/app/actions/getEvents";
import DetailsSection from "@/app/components/DetailsSection";
import classes from "@/app/utils/classes";
import LoadMore from "@/app/components/LoadMore";
import { type ReactNode, useState } from "react";
import { useTranslations } from "next-intl";
import useMultilingual from "@/app/utils/useMultilingual";

export default function EventsClient({
  rc,
  children,
}: {
  rc: RC;
  children: ReactNode;
}) {
  const t = useTranslations("cafe-events");
  const multilingual = useMultilingual();

  const closed = multilingual(rc.closed);

  return (
    <BasePage title={rc.name}>
      <div className="flex grow flex-col gap-2 overflow-y-auto px-3 pb-3">
        <DetailsSection title={t("open")}>
          {multilingual(rc.open)}
        </DetailsSection>
        {rc.rrule && (
          <DetailsSection
            title={t("rrule")}
            infoLink="https://medium.com/@edouard.courty/the-best-way-to-programmatically-handle-recurrence-11e9b489b27d"
            className="break-all"
          >
            {rc.rrule.length < 2 ? (
              rc.rrule
            ) : (
              <ul className="list-outside list-disc space-y-1 pl-4">
                {rc.rrule.map((rrule) => (
                  <li key={rrule}>{rrule}</li>
                ))}
              </ul>
            )}
          </DetailsSection>
        )}
        {closed && (
          <DetailsSection title={t("closed")}>{closed}</DetailsSection>
        )}
        <DetailsSection title={t("next")}>{children}</DetailsSection>
      </div>
    </BasePage>
  );
}

export function EventList({
  slug,
  initialEvents,
  numMonths,
  locale,
}: {
  slug: string;
  initialEvents: Event[];
  numMonths: number;
  locale: string;
}) {
  const [offset, setOffset] = useState(numMonths);
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const t = useTranslations("cafe-events");

  const loadMore = async () => {
    const additionalEvents = await getEvents({
      slug: slug,
      monthsOffset: offset,
      numMonths: numMonths,
      debug: true,
      locale,
    });
    setEvents([...events, ...additionalEvents]);
    setOffset(offset + numMonths);
  };

  return (
    <>
      <ul className="list-outside space-y-1 pl-4">
        {events.map(({ dateString, date, closedCause, exceptionCause }) => (
          <li
            key={
              dateString +
              date.slice(0, 4) +
              (exceptionCause ? "-exception" : "")
            }
            className="list-disc"
          >
            <strong
              className={classes("font-medium", closedCause && "line-through")}
            >
              {dateString} {date.slice(0, 4)}
            </strong>
            {closedCause && <p>{t("closedCause", { closedCause })}</p>}
            {exceptionCause && <p>{t("exceptionCause", { exceptionCause })}</p>}
          </li>
        ))}
      </ul>
      <LoadMore loadMore={loadMore} />
    </>
  );
}
