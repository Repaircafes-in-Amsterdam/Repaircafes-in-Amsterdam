import { expect, it } from "vitest";
import createTestEvent from "./createTestEvent";
import describeNextOpening from "./describeNextOpening";

const event = (dateString: string, startTime: string, endTime: string) =>
  createTestEvent({ dateString, startTime, endTime });

const tuesday = event("Dinsdag 5 januari", "09:30", "12:00");
const tuesdayAfternoon = event("Dinsdag 5 januari", "14:00", "17:00");
const thursday = event("Donderdag 7 januari", "10:00", "12:00");

it("describes the first day with its times", () => {
  expect(describeNextOpening([tuesday, thursday], "nl")).toBe(
    "Dinsdag 5 januari 9:30 - 12:00",
  );
  expect(describeNextOpening([tuesday, tuesdayAfternoon, thursday], "nl")).toBe(
    "Dinsdag 5 januari 9:30 - 12:00 en 14:00 - 17:00",
  );
});

it("has nothing to describe without events", () => {
  expect(describeNextOpening([], "nl")).toBeUndefined();
});
