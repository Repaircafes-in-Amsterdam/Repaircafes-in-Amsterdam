import { expect, test } from "vitest";
import { RC } from "@/app/types";
import createTestRC from "./createTestRC";
import createTestTranslator from "./createTestTranslator";
import getOpeningTimesText from "./getOpeningTimesText";

const TUESDAY = "FREQ=WEEKLY;BYDAY=TU";
const SATURDAY = "FREQ=WEEKLY;BYDAY=SA";

const getText = (options: Partial<RC>, locale: "nl" | "en" = "nl") =>
  getOpeningTimesText(
    createTestRC(options),
    createTestTranslator(locale),
    locale,
  );

test("should add the time to the days", () => {
  expect(
    getText({
      rrule: ["FREQ=MONTHLY;BYDAY=1TU"],
      startTime: ["13:00"],
      endTime: ["17:00"],
    }),
  ).toBe("Elke 1e dinsdag van de maand 13:00 - 17:00");
});

test("should combine multiple rules, each with its own time", () => {
  const options = {
    rrule: [TUESDAY, SATURDAY],
    startTime: ["10:30", "14:00"],
    endTime: ["12:00", "16:00"],
  };
  expect(getText(options)).toBe(
    "Elke dinsdag 10:30 - 12:00 en elke zaterdag 14:00 - 16:00",
  );
  expect(getText(options, "en")).toBe(
    "Every Tuesday 10:30 - 12:00 and every Saturday 14:00 - 16:00",
  );
});

test("should use the first time when a rule has no time of its own", () => {
  expect(
    getText({
      rrule: [TUESDAY, SATURDAY],
      startTime: ["10:00"],
      endTime: ["12:00"],
    }),
  ).toBe("Elke dinsdag 10:00 - 12:00 en elke zaterdag 10:00 - 12:00");
});

test("should only have the time for a rule we can't describe yet", () => {
  expect(
    getText({
      rrule: ["FREQ=MONTHLY;BYMONTHDAY=15"],
      startTime: ["10:00"],
      endTime: ["12:00"],
    }),
  ).toBe("10:00 - 12:00");
});
