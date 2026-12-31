import { describe, expect, it } from "vitest";
import createTestEvent from "@/app/utils/createTestEvent";
import getEventStats from "./getEventStats";

const event = (slug: string, day: string, festival = false) =>
  createTestEvent({
    slug,
    festival,
    date: `${day}T10:00:00+01:00`,
    startTime: "10:00",
    endTime: "12:30",
  });

describe("getEventStats", () => {
  it("adds up the hours and finds the busiest day", () => {
    expect(
      getEventStats([
        event("a", "2027-01-01"),
        event("b", "2027-01-01"),
        event("a", "2027-01-02"),
        event("a", "2027-01-02"),
        event("festival", "2027-01-01", true),
      ]),
    ).toEqual({ numHours: 12.5, numDaysWithEvents: 2, maxCafesPerDay: 2 });
  });

  it("works without events", () => {
    expect(getEventStats([])).toEqual({
      numHours: 0,
      numDaysWithEvents: 0,
      maxCafesPerDay: 0,
    });
  });
});
