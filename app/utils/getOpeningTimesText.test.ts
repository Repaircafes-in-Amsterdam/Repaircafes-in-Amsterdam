import { expect, test } from "vitest";
import type { Cafe } from "@/cms/payload-types";
import createTestCafe from "./createTestCafe";
import createTestTranslator from "./createTestTranslator";
import getOpeningTimesText from "./getOpeningTimesText";

const TUESDAY = "FREQ=WEEKLY;BYDAY=TU";
const SATURDAY = "FREQ=WEEKLY;BYDAY=SA";

const getText = (options: Partial<Cafe>, locale: "nl" | "en" = "nl") =>
  getOpeningTimesText(
    createTestCafe(options),
    createTestTranslator(locale),
    locale,
  );

test("should add the time to the days", () => {
  expect(
    getText({
      openingTimes: [
        {
          rrule: "FREQ=MONTHLY;BYDAY=1TU",
          startTime: "13:00",
          endTime: "17:00",
        },
      ],
    }),
  ).toBe("Elke 1e dinsdag van de maand 13:00 - 17:00");
});

test("should combine multiple rules, each with its own time", () => {
  const options = {
    openingTimes: [
      { rrule: TUESDAY, startTime: "10:30", endTime: "12:00" },
      { rrule: SATURDAY, startTime: "14:00", endTime: "16:00" },
    ],
  };
  expect(getText(options)).toBe(
    "Elke dinsdag 10:30 - 12:00 en elke zaterdag 14:00 - 16:00",
  );
  expect(getText(options, "en")).toBe(
    "Every Tuesday 10:30 - 12:00 and every Saturday 14:00 - 16:00",
  );
});

test("should only mention a shared time once", () => {
  expect(
    getText({
      openingTimes: [
        { rrule: TUESDAY, startTime: "10:00", endTime: "12:00" },
        { rrule: SATURDAY, startTime: "10:00", endTime: "12:00" },
      ],
    }),
  ).toBe("Elke dinsdag en zaterdag 10:00 - 12:00");
});

test("should only have the time for a rule we can't describe yet", () => {
  expect(
    getText({
      openingTimes: [
        {
          rrule: "FREQ=MONTHLY;BYMONTHDAY=15",
          startTime: "10:00",
          endTime: "12:00",
        },
      ],
    }),
  ).toBe("10:00 - 12:00");
});
