import { expect, test } from "vitest";
import createTestTranslator from "./createTestTranslator";
import describeRRules from "./describeRRules";

const describe = (rrule: string, locale: "nl" | "en") =>
  describeRRules([rrule], createTestTranslator(locale), locale);

test.each([
  ["FREQ=WEEKLY;BYDAY=TU", "Elke dinsdag", "Every Tuesday"],
  [
    "FREQ=WEEKLY;BYDAY=TU,TH",
    "Elke dinsdag en donderdag",
    "Every Tuesday and Thursday",
  ],
  [
    "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU",
    "Om de week op dinsdag",
    "Every other week on Tuesday",
  ],
  [
    "FREQ=MONTHLY;BYDAY=2SA",
    "Elke 2e zaterdag van de maand",
    "Every 2nd Saturday of the month",
  ],
  [
    "FREQ=MONTHLY;BYDAY=-1FR",
    "Elke laatste vrijdag van de maand",
    "Every last Friday of the month",
  ],
  [
    "FREQ=MONTHLY;BYDAY=4TH,5TH",
    "Elke 4e en 5e donderdag van de maand",
    "Every 4th and 5th Thursday of the month",
  ],
  [
    "FREQ=MONTHLY;BYDAY=1TU,3TU",
    "Elke 1e en 3e dinsdag van de maand",
    "Every 1st and 3rd Tuesday of the month",
  ],
  [
    "FREQ=MONTHLY;BYDAY=1WE,2WE,3WE,-1SA",
    "Elke 1e, 2e en 3e woensdag en laatste zaterdag van de maand",
    "Every 1st, 2nd, and 3rd Wednesday and last Saturday of the month",
  ],
])("should describe %s", (rrule, nl, en) => {
  expect(describe(rrule, "nl")).toBe(nl);
  expect(describe(rrule, "en")).toBe(en);
});

test.each([
  ["FREQ=MONTHLY;BYDAY=2SA", "FREQ=MONTHLY;BYSETPOS=2;BYDAY=SA;INTERVAL=1"],
  ["FREQ=MONTHLY;BYDAY=2SA", "BYDAY=+2SA;INTERVAL=1;FREQ=MONTHLY"],
  ["FREQ=MONTHLY;BYDAY=-1SU", "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=SU"],
  ["FREQ=MONTHLY;BYDAY=1TU,3TU", "FREQ=MONTHLY;BYDAY=3TU,1TU"],
  ["FREQ=MONTHLY;BYDAY=1TU,3TU", "FREQ=MONTHLY;BYSETPOS=1,3;BYDAY=TU"],
  ["FREQ=MONTHLY;BYDAY=1WE,-1MO", "FREQ=MONTHLY;BYDAY=-1MO,1WE"],
  ["FREQ=WEEKLY;BYDAY=TU,TH", "FREQ=WEEKLY;INTERVAL=1;BYDAY=TH,TU"],
])("should describe %s and %s the same", (a, b) => {
  expect(describe(a, "nl")).toBeTruthy();
  expect(describe(a, "nl")).toBe(describe(b, "nl"));
});

test.each([
  "",
  "FREQ=WEEKLY",
  "FREQ=DAILY",
  "FREQ=YEARLY;BYDAY=1MO",
  "FREQ=WEEKLY;INTERVAL=3;BYDAY=TU",
  "FREQ=WEEKLY;BYDAY=2TU",
  "FREQ=WEEKLY;BYDAY=XX",
  "FREQ=WEEKLY;BYDAY=TU;UNTIL=20270101T000000Z",
  "FREQ=MONTHLY;INTERVAL=2;BYDAY=1TU",
  "FREQ=MONTHLY;BYMONTHDAY=15",
  "FREQ=MONTHLY;BYDAY=TU",
  "FREQ=MONTHLY;BYDAY=1TU,WE",
  "FREQ=MONTHLY;BYDAY=-2TU",
  "FREQ=MONTHLY;BYDAY=0TU",
  "FREQ=MONTHLY;BYSETPOS=1;BYDAY=MO,TU",
  "FREQ=MONTHLY;BYSETPOS=1;BYDAY=1TU",
  "FREQ=WEEKLY;BYDAY=TU;BYDAY=WE",
])("should not describe %j", (rrule) => {
  expect(describe(rrule, "nl")).toBeUndefined();
});

test.each([
  [
    ["FREQ=WEEKLY;BYDAY=SA", "FREQ=WEEKLY;BYDAY=TU"],
    "Elke dinsdag en zaterdag",
    "Every Tuesday and Saturday",
  ],
  [
    ["FREQ=MONTHLY;BYDAY=1TU", "FREQ=MONTHLY;BYDAY=3SA"],
    "Elke 1e dinsdag en 3e zaterdag van de maand",
    "Every 1st Tuesday and 3rd Saturday of the month",
  ],
  [
    ["FREQ=MONTHLY;BYDAY=3TU", "FREQ=MONTHLY;BYSETPOS=1;BYDAY=TU"],
    "Elke 1e en 3e dinsdag van de maand",
    "Every 1st and 3rd Tuesday of the month",
  ],
  [
    ["FREQ=WEEKLY;BYDAY=TU", "FREQ=MONTHLY;BYDAY=1SA"],
    "Elke dinsdag en elke 1e zaterdag van de maand",
    "Every Tuesday and every 1st Saturday of the month",
  ],
])("should combine %j", (rrules, nl, en) => {
  expect(describeRRules(rrules, createTestTranslator("nl"), "nl")).toBe(nl);
  expect(describeRRules(rrules, createTestTranslator("en"), "en")).toBe(en);
});
