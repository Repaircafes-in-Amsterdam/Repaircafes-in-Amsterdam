import { Festival } from "@/app/types";
import getDateTime from "@/app/utils/getDateTime";
import { Event, WithContext } from "schema-dts";

function getTime(partialTime: string): string {
  return `${partialTime}:00`;
}

// The moment with the offset of Amsterdam at that time, like 2026-11-21T11:00:00+01:00
function getDateTimeString(date: string, time: string): string {
  return getDateTime(Temporal.PlainDate.from(date), time).toString({
    timeZoneName: "never",
  });
}

export default function getFestivalJsonLd(
  festival: Festival,
  locale: string,
): WithContext<Event> {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: festival.name,
    description: festival.description[locale],
    eventSchedule: {
      "@type": "Schedule",
      startDate: festival.dates[0],
      endDate: festival.dates[festival.dates.length - 1],
      startTime: getTime(festival.startTime),
      endTime: getTime(festival.endTime),
      scheduleTimezone: "Europe/Amsterdam",
    },
    startDate: getDateTimeString(festival.dates[0], festival.startTime),
    endDate: getDateTimeString(
      festival.dates[festival.dates.length - 1],
      festival.endTime,
    ),
    location: {
      "@type": "Place",
      name: festival.location,
      address: {
        "@type": "PostalAddress",
        streetAddress: festival.address,
        addressLocality: festival.district,
        addressCountry: "NL",
      },
    },
    url: festival.link || undefined,
  };
}
