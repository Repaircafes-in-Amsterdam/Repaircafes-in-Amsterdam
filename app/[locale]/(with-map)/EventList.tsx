"use client";
import Upcoming from "./Upcoming";
import { Event } from "@/app/types";
import { useEffect, useRef, useState } from "react";
import getEvents from "@/app/actions/getEvents";
import LoadMore from "@/app/components/LoadMore";
import useDistrict from "@/app/useDistrict";
import useOutsideOfficeHours from "@/app/useOutsideOfficeHours";
import filterEvents from "@/app/utils/filterEvents";

export default function EventList({
  initialEvents,
  numMonths,
  locale,
}: {
  initialEvents: Event[];
  numMonths: number;
  locale: string;
}) {
  const [offset, setOffset] = useState(numMonths);
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const numEmpty = useRef(0);

  // Next.js keeps this component (hidden) when you go to another page. Use the newer events
  // when you return and the server sent them, so ended events don't stay in the list.
  const [prevInitialEvents, setPrevInitialEvents] = useState(initialEvents);
  if (initialEvents !== prevInitialEvents) {
    setPrevInitialEvents(initialEvents);
    setEvents(initialEvents);
    setOffset(numMonths);
  }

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
    setEvents([...events, ...additionalEvents]);
    setOffset(offset + numMonths);
  };

  useEffect(() => {
    numEmpty.current = 0;
  }, [district, outsideOfficeHours]);

  return (
    <>
      <Upcoming events={filteredEvents} />
      <LoadMore loadMore={loadMore} />
    </>
  );
}
