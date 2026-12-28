import { describe, it, expect } from "vitest";
import hasOutOfOfficeHours from "./hasOutOfOfficeHours";
import createTestCafe from "./createTestCafe";

describe("hasOutOfOfficeHours", () => {
  it("returns true for events ending after 18:00 on weekdays", () => {
    const rc = createTestCafe({
      openingTimes: [
        {
          rrule: "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR",
          startTime: "10:00",
          endTime: "19:00",
        },
      ],
    });
    expect(hasOutOfOfficeHours(rc)).toBe(true);
  });

  it("returns false for events ending before 18:00 on weekdays", () => {
    const rc = createTestCafe({
      openingTimes: [
        {
          rrule: "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR",
          startTime: "10:00",
          endTime: "17:00",
        },
      ],
    });
    expect(hasOutOfOfficeHours(rc)).toBe(false);
  });

  it("returns true for events on weekends regardless of end time", () => {
    const rc = createTestCafe({
      openingTimes: [
        {
          rrule: "FREQ=WEEKLY;BYDAY=SA,SU",
          startTime: "10:00",
          endTime: "10:00",
        },
      ],
    });
    expect(hasOutOfOfficeHours(rc)).toBe(true);
  });

  it("handles multiple rrules and endTimes", () => {
    const rc = createTestCafe({
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=MO", startTime: "10:00", endTime: "12:00" },
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "20:00" },
      ],
    });
    expect(hasOutOfOfficeHours(rc)).toBe(true);
  });

  it("returns false for weekdays ending before 18:00 with multiple endTimes", () => {
    const rc = createTestCafe({
      openingTimes: [
        {
          rrule: "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR",
          startTime: "10:00",
          endTime: "17:00",
        },
      ],
    });
    expect(hasOutOfOfficeHours(rc)).toBe(false);
  });
});
