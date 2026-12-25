import { expect, it } from "vitest";
import getTimeRange from "./getTimeRange";

it.each([
  ["09:30", "12:00", "9:30 - 12:00"],
  ["10:00", "20:00", "10:00 - 20:00"],
  ["00:30", "01:00", "0:30 - 1:00"],
  [undefined, "12:00", "? - 12:00"],
])("shows %s and %s as %s", (startTime, endTime, text) => {
  expect(getTimeRange({ startTime, endTime })).toBe(text);
});
