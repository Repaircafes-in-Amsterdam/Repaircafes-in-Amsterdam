"use server";
import { io } from "next/cache";
import cafesData from "@/data/data/cafes.json";
import festivalsData from "@/data/data/festivals.json";
import { RC, Event, Festival } from "@/app/types";
import getDateString from "@/app/utils/getDateString";
import isClosed from "@/app/utils/isClosed";
import getDateTime from "@/app/utils/getDateTime";
import { getOccurrences } from "@/app/utils/recurrence";
import { TIME_ZONE } from "../constants";

// const LOCALE = "NL-nl";

function createEvent({
  name,
  slug,
  district,
  verified = true,
  festival = false,
  date,
  startTime,
  endTime,
  closedCause,
  exceptionCause,
  locale,
}: {
  name: string;
  slug: string;
  district: string;
  verified?: boolean;
  festival?: boolean;
  date: Temporal.PlainDate;
  startTime: string;
  endTime: string;
  closedCause?: string;
  exceptionCause?: string;
  locale: string;
}): Event {
  return {
    date: getDateTime(date, startTime).toString({ timeZoneName: "never" }),
    dayOfWeek: date.dayOfWeek,
    dateString: getDateString(date, locale),
    startTime,
    endTime,
    closedCause,
    exceptionCause,
    name: name,
    slug: slug,
    district: district,
    verified: verified,
    festival: festival,
  };
}

// Get all events organized until next month
// If a slug is provided, only get events for that Repair Café
export default async function getEvents({
  slug,
  monthsOffset = 0,
  numMonths = 1,
  debug = false,
  locale,
}: {
  slug?: string;
  monthsOffset?: number;
  numMonths?: number;
  debug?: boolean;
  locale: string;
}) {
  // Keep the current time out of prerendered pages, so this only runs per request (or inside
  // "use cache"). Next.js doesn't detect Temporal.Now itself, like it does for Date: without
  // this the events would silently be those of the moment of the build.
  await io();

  // Tests can fix "now" with E2E_NOW, so the agenda is the same on every run.
  const now = process.env.E2E_NOW
    ? Temporal.Instant.from(process.env.E2E_NOW)
    : Temporal.Now.instant();
  const startDate = now
    .toZonedDateTimeISO(TIME_ZONE)
    .add({ months: monthsOffset });
  const endDate = startDate.add({ months: numMonths });
  const firstDay = startDate.toPlainDate();
  const lastDay = endDate.toPlainDate();

  const events: { event: Event; start: number }[] = [];
  const addEvent = (event: Event, date: Temporal.PlainDate) => {
    const start = getDateTime(date, event.startTime).epochMilliseconds;
    const end = getDateTime(date, event.endTime).epochMilliseconds;
    // Festivals are included until they end, other events until they start.
    if (
      end > startDate.epochMilliseconds &&
      (event.festival ? end : start) < endDate.epochMilliseconds
    ) {
      events.push({ event, start });
    }
  };
  const isInRange = (date: Temporal.PlainDate) =>
    Temporal.PlainDate.compare(date, firstDay) >= 0 &&
    Temporal.PlainDate.compare(date, lastDay) <= 0;

  const rcs = slug ? cafesData.filter((rc) => rc.slug === slug) : cafesData;

  for (const rc of rcs as RC[]) {
    if (!rc.rrule) continue;
    const { name, slug, district, verified } = rc;

    rc.rrule.forEach((rrule: string, index: number) => {
      const startTime = rc.startTime[index] || rc.startTime[0];
      const endTime = rc.endTime[index] || rc.endTime[0];

      for (const date of getOccurrences(rrule, firstDay, lastDay)) {
        const event = createEvent({
          name,
          slug,
          district,
          verified,
          date,
          startTime,
          endTime,
          locale,
        });

        const closedCause = isClosed(event, rc);
        if (debug && closedCause) {
          event.closedCause = closedCause;
        }
        if (!closedCause || debug) {
          addEvent(event, date);
        }
      }
    });

    // add exceptions
    for (const exception of rc.exceptions) {
      const date = Temporal.PlainDate.from(exception);
      if (!isInRange(date)) continue;
      const event = createEvent({
        name,
        slug,
        district,
        verified,
        date,
        startTime: rc.startTime[0],
        endTime: rc.endTime[0],
        exceptionCause: exception,
        locale,
      });
      addEvent(event, date);
    }
  }

  // Add festivals
  if (!slug) {
    for (const festival of festivalsData as Festival[]) {
      const { name, slug, district, dates, startTime, endTime } = festival;
      for (const rawDate of dates) {
        const date = Temporal.PlainDate.from(rawDate);
        if (!isInRange(date)) continue;
        const event = createEvent({
          name,
          slug,
          district,
          festival: true,
          date,
          startTime,
          endTime,
          locale,
        });
        addEvent(event, date);
      }
    }
  }

  // Sort on date
  return events.sort((a, b) => a.start - b.start).map(({ event }) => event);
}
