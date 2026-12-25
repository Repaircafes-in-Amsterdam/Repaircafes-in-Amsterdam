import type { Festival } from "@/cms/payload-types";
import getDateTime from "@/app/utils/getDateTime";
import { toDay } from "@/cms/utils/today";
import { getFullAddress } from "@/app/utils/getAddress";
import { Event, WithContext } from "schema-dts";

function getTime(partialTime: string): string {
  return `${partialTime}:00`;
}

// The moment with the offset of Amsterdam at that time, like 2026-11-21T11:00:00+01:00
function getDateTimeString(date: Temporal.PlainDate, time: string): string {
  return getDateTime(date, time).toString({
    timeZoneName: "never",
  });
}

export default function getFestivalJsonLd(
  festival: Festival,
): WithContext<Event> {
  const firstDay = toDay(festival.dates[0].date);
  const lastDay = toDay(festival.dates[festival.dates.length - 1].date);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: festival.name,
    description: festival.description,
    eventSchedule: {
      "@type": "Schedule",
      startDate: firstDay.toString(),
      endDate: lastDay.toString(),
      startTime: getTime(festival.startTime),
      endTime: getTime(festival.endTime),
      scheduleTimezone: "Europe/Amsterdam",
    },
    startDate: getDateTimeString(firstDay, festival.startTime),
    endDate: getDateTimeString(lastDay, festival.endTime),
    location: {
      "@type": "Place",
      name: festival.location,
      address: {
        "@type": "PostalAddress",
        streetAddress: getFullAddress(festival),
        addressLocality: festival.district,
        addressCountry: "NL",
      },
    },
    url: festival.link || undefined,
  };
}
