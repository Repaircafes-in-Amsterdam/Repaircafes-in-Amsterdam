"use server";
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

// An event with its start and end time, so it can be filtered on the current time.
type Candidate = { event: Event; start: number; end: number };

// Calculating the events is slow (time zones, repeat rules), while the result only depends on the
// days of the range. So the events of a range are calculated once and kept in memory, and only the
// filter on the current time runs on every call. Ended events disappear just as quickly as before.
const candidatesCache = new Map<string, Candidate[]>();
// Ranges of earlier days are never asked for again. A Map keeps its insertion order, so once the
// cache is full the oldest range is dropped, which is one of an earlier day first.
const MAX_CACHED_RANGES = 500;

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

  const key = [firstDay, lastDay, slug, debug, locale].join("|");
  let candidates = candidatesCache.get(key);
  if (!candidates) {
    if (candidatesCache.size >= MAX_CACHED_RANGES) {
      candidatesCache.delete(candidatesCache.keys().next().value!);
    }
    candidates = getCandidates({ slug, firstDay, lastDay, debug, locale });
    candidatesCache.set(key, candidates);
  }

  const start = startDate.epochMilliseconds;
  const end = endDate.epochMilliseconds;
  return (
    candidates
      // Festivals are included until they end, other events until they start.
      .filter(
        (candidate) =>
          candidate.end > start &&
          (candidate.event.festival ? candidate.end : candidate.start) < end,
      )
      // Copies, so callers can't change the cached events.
      .map((candidate): Event => ({ ...candidate.event }))
  );
}

// All events that take place from the first up to and including the last day, sorted on date.
function getCandidates({
  slug,
  firstDay,
  lastDay,
  debug,
  locale,
}: {
  slug?: string;
  firstDay: Temporal.PlainDate;
  lastDay: Temporal.PlainDate;
  debug: boolean;
  locale: string;
}) {
  const candidates: Candidate[] = [];
  const addCandidate = (event: Event, date: Temporal.PlainDate) =>
    candidates.push({
      event,
      start: getDateTime(date, event.startTime).epochMilliseconds,
      end: getDateTime(date, event.endTime).epochMilliseconds,
    });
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
          addCandidate(event, date);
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
      addCandidate(event, date);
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
        addCandidate(event, date);
      }
    }
  }

  // Sort on date. The sort is stable, so filtering afterwards keeps the same order as before.
  candidates.sort((a, b) => a.start - b.start);

  return candidates;
}
