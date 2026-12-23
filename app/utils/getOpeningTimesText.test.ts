import { expect, test } from "vitest";
import createTestRC from "./createTestRC";
import getOpeningTimesText from "./getOpeningTimesText";

test("should add the time to the days", () => {
  const rc = createTestRC({
    open: { nl: ["Elke 1e dinsdag van de maand"] },
    startTime: ["13:00"],
    endTime: ["17:00"],
  });
  expect(getOpeningTimesText(rc, "nl")).toBe(
    "Elke 1e dinsdag van de maand 13:00 - 17:00",
  );
});

test("should combine multiple rules, each with its own time", () => {
  const rc = createTestRC({
    open: {
      nl: ["Elke dinsdag", "Elke zaterdag"],
      en: ["Every Tuesday", "Every Saturday"],
    },
    startTime: ["10:30", "14:00"],
    endTime: ["12:00", "16:00"],
  });
  expect(getOpeningTimesText(rc, "nl")).toBe(
    "Elke dinsdag 10:30 - 12:00 en elke zaterdag 14:00 - 16:00",
  );
  expect(getOpeningTimesText(rc, "en")).toBe(
    "Every Tuesday 10:30 - 12:00 and every Saturday 14:00 - 16:00",
  );
});

test("should use the first time when a rule has no time of its own", () => {
  const rc = createTestRC({
    open: { nl: ["Elke dinsdag", "Elke zaterdag"] },
    startTime: ["10:00"],
    endTime: ["12:00"],
  });
  expect(getOpeningTimesText(rc, "nl")).toBe(
    "Elke dinsdag 10:00 - 12:00 en elke zaterdag 10:00 - 12:00",
  );
});

test("should be empty for a missing locale", () => {
  expect(getOpeningTimesText(createTestRC({ open: {} }), "nl")).toBe("");
});
