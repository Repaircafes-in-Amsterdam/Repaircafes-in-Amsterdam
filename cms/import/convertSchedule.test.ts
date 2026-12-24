import { describe, expect, it } from "vitest";
import type { Event, RC } from "@/app/types";
import isClosed from "@/app/utils/isClosed";
import { getOccurrences } from "@/app/utils/recurrenceRules";
import cafes from "@/data/data/cafes.json";
import { getOpeningDays } from "../utils/openingDays";
import convertSchedule, { convertClosedRange } from "./convertSchedule";

const range = (from: string, until: string | null, yearly: boolean) => ({
  from: `${from}T12:00:00.000Z`,
  until: until && `${until}T12:00:00.000Z`,
  yearly,
});

describe("convertClosedRange", () => {
  it.each([
    ["2026-05-05", range("2026-05-05", null, false)],
    ["2026-07-13:2026-07-27", range("2026-07-13", "2026-07-27", false)],
    ["2026-02:2026-03", range("2026-02-01", "2026-03-31", false)],
    ["2027:2035", range("2027-01-01", "2035-12-31", false)],
    ["12-31", range("2028-12-31", null, true)],
    ["02", range("2028-02-01", "2028-02-29", true)],
    ["07:08", range("2028-07-01", "2028-08-31", true)],
    ["12:01", range("2027-12-01", "2028-01-31", true)],
  ])("converts %s", (text, expected) => {
    expect(convertClosedRange(text)).toEqual(expected);
  });

  it.each(["", "summer", "2026-13", "2026-02-30", "08:2026-09"])(
    "refuses %s",
    (text) => {
      expect(() => convertClosedRange(text)).toThrow();
    },
  );
});

// How the website does it now, see getEvents
function getCurrentOpeningDays(
  cafe: RC,
  firstDay: Temporal.PlainDate,
  lastDay: Temporal.PlainDate,
) {
  const regular = cafe.rrule
    .flatMap((rule) => getOccurrences(rule, firstDay, lastDay))
    .filter((date) => !isClosed({ date: date.toString() } as Event, cafe));
  const extra = cafe.exceptions
    .map((day) => Temporal.PlainDate.from(day))
    .filter(
      (day) =>
        Temporal.PlainDate.compare(day, firstDay) >= 0 &&
        Temporal.PlainDate.compare(day, lastDay) <= 0,
    );
  return [...new Set([...regular, ...extra].map(String))].sort();
}

describe("the converted Repair Cafés", () => {
  it.each((cafes as RC[]).map((cafe) => [cafe.name, cafe] as const))(
    "%s keeps its opening days",
    (_name, cafe) => {
      const firstDay = Temporal.PlainDate.from("2024-01-01");
      const lastDay = Temporal.PlainDate.from("2028-12-31");
      expect(
        getOpeningDays(convertSchedule(cafe), firstDay, lastDay).map(String),
      ).toEqual(getCurrentOpeningDays(cafe, firstDay, lastDay));
    },
  );
});
