"use client";
import DistrictSelect from "@/app/components/DistrictSelect";
import OfficeHoursCheckbox from "@/app/components/OfficeHoursCheckbox";
import Upcoming from "./Upcoming";
import { Event } from "@/app/types";
import { useEffect, useRef, useState } from "react";
import getEvents from "@/app/actions/getEvents";
import LoadMore from "@/app/components/LoadMore";
import BasePage from "@/app/components/BasePage";
import { useTranslations } from "next-intl";
import useDistrict from "@/app/useDistrict";
import useOutsideOfficeHours from "@/app/useOutsideOfficeHours";
import filterEvents from "@/app/utils/filterEvents";

export default function ListPanel({
  initialEvents,
  numMonths,
  locale,
}: {
  initialEvents: Event[];
  numMonths: number;
  locale: string;
}) {
  const [offset, setOffset] = useState(numMonths);
  const [moreEvents, setMoreEvents] = useState<Event[]>([]);
  const events = [...initialEvents, ...moreEvents];
  // A preview gets other events after saving or going to another page
  const [previousEvents, setPreviousEvents] = useState(initialEvents);
  if (initialEvents !== previousEvents) {
    setPreviousEvents(initialEvents);
    setMoreEvents([]);
    setOffset(numMonths);
  }
  const t = useTranslations("agenda");
  const numEmpty = useRef(0);
  const { value: district } = useDistrict();
  const { value: rawOutsideOfficeHours } = useOutsideOfficeHours();
  const outsideOfficeHours = rawOutsideOfficeHours === "true";
  const filteredEvents = filterEvents(events, district, outsideOfficeHours);

  const loadMore = async () => {
    if (numEmpty.current > 3) return;
    const additionalEvents = await getEvents({ monthsOffset: offset, locale });
    numEmpty.current =
      filterEvents(additionalEvents, district, outsideOfficeHours).length === 0
        ? numEmpty.current + 1
        : 0;
    setMoreEvents([...moreEvents, ...additionalEvents]);
    setOffset(offset + numMonths);
  };

  useEffect(() => {
    numEmpty.current = 0;
  }, [district, outsideOfficeHours]);

  return (
    <BasePage
      showHeader={false}
      title={t("title")}
      side
      // Below xl, hide the agenda while a sub-route page (a cafe or festival) is shown next to it.
      // This is CSS instead of React state (useSelectedLayoutSegment), so the agenda only reappears
      // in the same DOM update that removes the sub-route page. With React state the agenda was shown
      // first, and if the browser laid out that in-between state (for example because the focused
      // back link was removed), its scroll position was lost. See issue #68.
      className="max-xl:[&:has(~[data-side-panel])]:hidden"
    >
      <div className="flex flex-wrap gap-x-3 gap-y-2 px-3 py-3">
        <DistrictSelect />
        <OfficeHoursCheckbox />
      </div>
      <div className="flex h-px grow flex-col overflow-y-auto">
        <Upcoming events={filteredEvents} />
        <LoadMore loadMore={loadMore} />
      </div>
    </BasePage>
  );
}
