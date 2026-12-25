"use server";
import { getCafe, getCafes } from "@/app/data/cafes";
import { getFestivals } from "@/app/data/festivals";
import { Event } from "@/app/types";
import getDateString from "@/app/utils/getDateString";
import getDateTime from "@/app/utils/getDateTime";
import getNow from "@/app/utils/getNow";
import { getOpenings } from "@/cms/utils/openingDays";
import { toDay } from "@/cms/utils/today";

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
  const startDate = getNow().add({ months: monthsOffset });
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

  const cafes = slug ? [await getCafe(slug, locale)] : await getCafes(locale);

  for (const cafe of cafes) {
    if (!cafe) continue;
    const { name, slug, district, verified } = cafe;

    for (const opening of getOpenings(cafe, firstDay, lastDay)) {
      const { date, startTime, endTime, closedCause, isExtra } = opening;
      if (closedCause && !debug) continue;
      const event = createEvent({
        name,
        slug,
        district,
        verified: !!verified,
        date,
        startTime,
        endTime,
        closedCause,
        exceptionCause: isExtra ? date.toString() : undefined,
        locale,
      });
      addEvent(event, date);
    }
  }

  // Add festivals
  if (!slug) {
    for (const festival of await getFestivals(locale)) {
      const { name, slug, district, dates, startTime, endTime } = festival;
      for (const { date: rawDate } of dates) {
        const date = toDay(rawDate);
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
