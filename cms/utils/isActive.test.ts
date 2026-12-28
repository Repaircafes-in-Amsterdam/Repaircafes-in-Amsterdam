import { expect, it } from "vitest";
import isActive from "./isActive";

const today = Temporal.PlainDate.from("2027-01-15");
const day = (value: string) => `${value}T12:00:00.000Z`;

it("is always active without dates", () => {
  expect(isActive({}, today)).toBe(true);
  expect(isActive({ startDate: null, endDate: null }, today)).toBe(true);
});

it("includes the start and end date themselves", () => {
  expect(isActive({ startDate: day("2027-01-15") }, today)).toBe(true);
  expect(isActive({ startDate: day("2027-01-16") }, today)).toBe(false);
  expect(isActive({ endDate: day("2027-01-15") }, today)).toBe(true);
  expect(isActive({ endDate: day("2027-01-14") }, today)).toBe(false);
});

it("needs both dates to fit", () => {
  const startDate = day("2027-01-01");
  expect(isActive({ startDate, endDate: day("2027-01-31") }, today)).toBe(true);
  expect(isActive({ startDate, endDate: day("2027-01-10") }, today)).toBe(
    false,
  );
});
