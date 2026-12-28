import { expect, it } from "vitest";
import { describeDate, describeOpeningTime, describePeriod } from "./rowLabels";

const times = { startTime: "09:30", endTime: "12:00" };
const from = "2027-07-01T12:00:00.000Z";
const until = "2027-08-31T12:00:00.000Z";

it.each([
  [{ rrule: "FREQ=WEEKLY;BYDAY=TU", ...times }, "Elke dinsdag 9:30 - 12:00"],
  [{ rrule: " freq=weekly;byday=tu ", ...times }, "Elke dinsdag 9:30 - 12:00"],
  [{ rrule: "FREQ=WEEKLY;BYDAY=TU" }, "Elke dinsdag"],
  [{ rrule: "FREQ=YEARLY;BYMONTHDAY=1" }, "FREQ=YEARLY;BYMONTHDAY=1"],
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
  [{ from, until }, "1 juli 2027 t/m 31 augustus 2027"],
  [{ from, until, yearly: true }, "1 juli t/m 31 augustus (elk jaar)"],
  [{ until }, undefined],
])("describes the period %j", (period, expected) => {
  expect(describePeriod(period, "nl")).toBe(expected);
});
