"use server";
import { rrulestr } from "rrule";
import cafesData from "@/data/data/cafes.json";
import festivalsData from "@/data/data/festivals.json";
import { RC, Event, Festival } from "@/app/types";
import getDateString from "@/app/utils/getDateString";
import isClosed from "@/app/utils/isClosed";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { TIME_ZONE } from "../constants";

// const LOCALE = "NL-nl";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault(TIME_ZONE);

// Exceptions and festivals come from static data, while parsing a date with a time zone is slow.
// So each date is parsed once. Dayjs objects are immutable, so sharing them is safe.
const parsedDateTimes = new Map<string, dayjs.Dayjs>();
function parseDateTime(dateTime: string) {
  let date = parsedDateTimes.get(dateTime);
  if (!date) {
    date = dayjs.tz(dateTime);
    parsedDateTimes.set(dateTime, date);
  }
  return date;
}

// Construct a date object for the occurrence date with the time from the RC data, in the correct timezone
function getOccurrenceDateTime(occurrence: Date, time: string) {
  const [hour, minute] = time.split(":").map(Number);

  return dayjs(occurrence)
    .tz(TIME_ZONE)
    .hour(hour)
    .minute(minute)
    .second(0)
    .millisecond(0);
}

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
  date: Date;
  startTime: string;
  endTime: string;
  closedCause?: string;
  exceptionCause?: string;
  locale: string;
}): Event {
  return {
    date,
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
  const now = process.env.E2E_NOW ? dayjs(process.env.E2E_NOW) : dayjs();
  const startDate = now.tz(TIME_ZONE).add(monthsOffset, "month");
  const endDate = startDate.add(numMonths, "month");
  const rangeStart = startDate.startOf("day");
  const rangeEnd = endDate.endOf("day");

  const key = [
    rangeStart.valueOf(),
    rangeEnd.valueOf(),
    slug,
    debug,
    locale,
  ].join("|");
  let candidates = candidatesCache.get(key);
  if (!candidates) {
    if (candidatesCache.size >= MAX_CACHED_RANGES) {
      candidatesCache.delete(candidatesCache.keys().next().value!);
    }
    candidates = getCandidates({ slug, rangeStart, rangeEnd, debug, locale });
    candidatesCache.set(key, candidates);
  }

  const start = startDate.valueOf();
  const end = endDate.valueOf();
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

// All events that take place on the days of the range, sorted on date.
function getCandidates({
  slug,
  rangeStart,
  rangeEnd,
  debug,
  locale,
}: {
  slug?: string;
  rangeStart: dayjs.Dayjs;
  rangeEnd: dayjs.Dayjs;
  debug: boolean;
  locale: string;
}) {
  const candidates: Candidate[] = [];

  const rcs = slug ? cafesData.filter((rc) => rc.slug === slug) : cafesData;

  for (const rc of rcs as RC[]) {
    if (!rc.rrule) continue;
    rc.rrule.forEach((rrule: string, index: number) => {
      const startTime = rc.startTime[index] || rc.startTime[0];
      const endTime = rc.endTime[index] || rc.endTime[0];
      const fullRRule = `${rrule};BYHOUR=0;BYMINUTE=0;BYSECOND=0`;

      const rule = rrulestr(fullRRule, {
        // Start the rule a day earlier to ensure we include events that started before the range but end within the range
        dtstart: rangeStart.subtract(1, "day").toDate(),
        tzid: TIME_ZONE,
      });
      const occurrences = rule.between(
        rangeStart.toDate(),
        rangeEnd.toDate(),
        true,
      );
      for (const occurrence of occurrences) {
        const occurrenceStartDate = getOccurrenceDateTime(
          occurrence,
          startTime,
        );
        const occurrenceEndDate = getOccurrenceDateTime(occurrence, endTime);

        // Filter against the event's real Amsterdam end time so DST transitions are handled correctly.
        if (
          !occurrenceEndDate.isAfter(rangeStart) ||
          !occurrenceStartDate.isBefore(rangeEnd)
        ) {
          continue;
        }

        const { name, slug, district, verified } = rc;
        const event: Event = createEvent({
          name,
          slug,
          district,
          verified,
          date: occurrenceStartDate.toDate(),
          startTime,
          endTime,
          locale,
        });

        const closedCause = isClosed(event, rc);
        if (debug && closedCause) {
          event.closedCause = closedCause;
        }
        if (!closedCause || debug) {
          candidates.push({
            event,
            start: occurrenceStartDate.valueOf(),
            end: occurrenceEndDate.valueOf(),
          });
        }
      }
    });

    // add exceptions
    for (const exception of rc.exceptions) {
      const startTime = rc.startTime[0];
      const endTime = rc.endTime[0];
      const exceptionStartDate = parseDateTime(`${exception} ${startTime}`);
      const exceptionEndDate = parseDateTime(`${exception} ${endTime}`);
      if (
        exceptionEndDate.isAfter(rangeStart) &&
        exceptionStartDate.isBefore(rangeEnd)
      ) {
        const { name, slug, district, verified } = rc;
        candidates.push({
          event: createEvent({
            name,
            slug,
            district,
            verified,
            date: exceptionStartDate.toDate(),
            startTime,
            endTime,
            exceptionCause: exception,
            locale,
          }),
          start: exceptionStartDate.valueOf(),
          end: exceptionEndDate.valueOf(),
        });
      }
    }
  }

  // Add festivals
  if (!slug) {
    for (const festival of festivalsData as Festival[]) {
      const {
        name,
        slug,
        district,
        dates: rawDates,
        startTime,
        endTime,
      } = festival;
      for (const rawDate of rawDates) {
        const festivalStartDate = parseDateTime(`${rawDate}T${startTime}`);
        // using end time so we include already started festivals
        const festivalEndDate = parseDateTime(`${rawDate}T${endTime}`);
        if (
          festivalEndDate.isAfter(rangeStart) &&
          festivalEndDate.isBefore(rangeEnd)
        ) {
          candidates.push({
            event: createEvent({
              name,
              slug,
              district,
              festival: true,
              date: festivalStartDate.toDate(),
              startTime,
              endTime,
              locale,
            }),
            start: festivalStartDate.valueOf(),
            end: festivalEndDate.valueOf(),
          });
        }
      }
    }
  }

  // Sort on date. The sort is stable, so filtering afterwards keeps the same order as before.
  candidates.sort((a, b) => a.start - b.start);

  return candidates;
}
