import { describe, expect, it } from "vitest";
import { formatRecent } from "./formatRecent";

const today = Temporal.PlainDate.from("2027-01-02");

describe("formatRecent", () => {
  it.each([
    ["2027-01-02T10:20:00.000Z", "vandaag, 11:20", "today, 11:20"],
    ["2027-01-01T15:05:00.000Z", "gisteren, 16:05", "yesterday, 16:05"],
    // Already the next day in Amsterdam
    ["2027-01-01T23:30:00.000Z", "vandaag, 00:30", "today, 00:30"],
    ["2026-12-28T08:41:00.000Z", "28 dec 2026, 09:41", "28 Dec 2026, 09:41"],
  ])("shows %s as %s", (moment, dutch, english) => {
    expect(formatRecent(moment, "nl", today)).toBe(dutch);
    expect(formatRecent(moment, "en", today)).toBe(english);
  });
});
