import { expect, it } from "vitest";
import { cafeCount, paragraph, richText } from "../pageContents/richText";
import {
  describeActivePeriod,
  describeBlock,
  describeClosed,
  describeDate,
  describeOpeningTime,
  describePeriod,
} from "./rowLabels";

const times = { startTime: "09:30", endTime: "12:00" };
const from = "2027-07-01T12:00:00.000Z";
const until = "2027-08-31T12:00:00.000Z";

it.each([
  [{ rrule: "FREQ=WEEKLY;BYDAY=TU", ...times }, "Elke dinsdag 9:30 - 12:00"],
  [{ rrule: " freq=weekly;byday=tu ", ...times }, "Elke dinsdag 9:30 - 12:00"],
  [{ rrule: "FREQ=WEEKLY;BYDAY=TU" }, "Elke dinsdag"],
  [{ rrule: "FREQ=YEARLY;BYMONTHDAY=1" }, "FREQ=YEARLY;BYMONTHDAY=1"],
  [{ rrule: "FREQ=MONTHLY;BYDAY=TU", ...times }, undefined],
  [{ rrule: "" }, undefined],
  [{}, undefined],
])("describes the opening time %j", (openingTime, expected) => {
  expect(describeOpeningTime(openingTime, "nl")).toBe(expected);
});

it("describes opening times in English", () => {
  expect(
    describeOpeningTime({ rrule: "FREQ=WEEKLY;BYDAY=TU", ...times }, "en"),
  ).toBe("Every Tuesday 9:30 - 12:00");
});

it("describes dates", () => {
  expect(describeDate({ date: from }, "nl")).toBe("donderdag 1 juli 2027");
  expect(describeDate({ date: from, ...times }, "nl")).toBe(
    "donderdag 1 juli 2027 9:30 - 12:00",
  );
  expect(describeDate({}, "nl")).toBeUndefined();
});

it.each([
  [{ from }, "1 juli 2027"],
  [{ from, until }, "1 juli t/m 31 augustus 2027"],
  [{ from: "2027-02-20", until: "2027-02-28" }, "20 t/m 28 februari 2027"],
  [
    { from: "2026-12-19", until: "2027-01-03" },
    "19 december 2026 t/m 3 januari 2027",
  ],
  [{ from, until: from }, "1 juli 2027"],
  [
    { from: "2026-12-19", until: "2027-01-03", yearly: true },
    "19 december t/m 3 januari (elk jaar)",
  ],
  [{ from, until, yearly: true }, "1 juli t/m 31 augustus (elk jaar)"],
  [{ until }, undefined],
])("describes the period %j", (period, expected) => {
  expect(describePeriod(period, "nl")).toBe(expected);
});

it("describes periods in English", () => {
  expect(
    describePeriod({ from: "2027-02-20", until: "2027-02-28" }, "en"),
  ).toBe("20 until 28 February 2027");
});

it.each([
  [{ text: "Juli en\n augustus ", numPeriods: 1 }, "Juli en augustus"],
  [{ numPeriods: 1 }, "Zomervakantie, Ramadan, 1 periode"],
  [{ text: " ", numPeriods: 2 }, "Zomervakantie, Ramadan, 2 periodes"],
])("describes when it's closed with %j", (closed, expected) => {
  expect(
    describeClosed({ during: ["summerHolidays", "ramadan"], ...closed }, "nl"),
  ).toBe(expected);
});

it("describes that nothing is filled in about being closed", () => {
  expect(describeClosed({ during: [], numPeriods: 0 }, "nl")).toBe(
    "Niets ingevuld",
  );
  expect(describeClosed({ during: [], numPeriods: 0 }, "en")).toBe(
    "Nothing filled in",
  );
});

it.each([
  [
    {
      blockType: "text" as const,
      text: richText(paragraph("Er zijn ", cafeCount, " Repair Cafés.")),
    },
    "Er zijn … Repair Cafés.",
  ],
  [{ blockType: "text" as const }, undefined],
  [{ blockType: "video" as const, title: "Video" }, "Video"],
  [{ blockType: "faq" as const, items: [] }, "0 vragen"],
  [
    { blockType: "contact" as const, email: "info@example.org" },
    "info@example.org",
  ],
])("describes the block %j", (block, expected) => {
  expect(describeBlock(block, "nl")).toBe(expected);
});

it.each([
  ["2027-06-30", "start op 1 juli 2027", "stopt na 31 augustus 2027"],
  ["2027-07-01", "gestart op 1 juli 2027", "stopt na 31 augustus 2027"],
  ["2027-08-31", "gestart op 1 juli 2027", "stopt na 31 augustus 2027"],
  ["2027-09-01", "gestart op 1 juli 2027", "gestopt na 31 augustus 2027"],
])("describes on %s when it starts and stops", (today, start, stop) => {
  const describe = (period: { startDate?: string; endDate?: string }) =>
    describeActivePeriod(period, "nl", today);
  expect(describe({ startDate: from })).toBe(start);
  expect(describe({ endDate: until })).toBe(stop);
  expect(describe({ startDate: from, endDate: until })).toBe(
    `${start}, ${stop}`,
  );
});

it("describes starting and stopping in English", () => {
  expect(
    describeActivePeriod(
      { startDate: from, endDate: until },
      "en",
      "2027-07-15",
    ),
  ).toBe("started on 1 July 2027, stops after 31 August 2027");
});

it("describes that no start or stop is planned", () => {
  expect(describeActivePeriod({ startDate: null }, "nl")).toBe("niets gepland");
  expect(describeActivePeriod({}, "en")).toBe("nothing planned");
});
