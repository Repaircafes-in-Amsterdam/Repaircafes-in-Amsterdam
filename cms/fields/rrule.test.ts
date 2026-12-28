import { describe, expect, it } from "vitest";
import cafes from "@/data/data/cafes.json";
import { findRRuleProblem } from "./rrule";

describe("findRRuleProblem", () => {
  it("accepts all current rules", () => {
    for (const rule of cafes.flatMap(({ rrule }) => rrule))
      expect(findRRuleProblem(rule), rule).toBeUndefined();
  });

  it.each([
    "FREQ=WEEKLY;BYDAY=TU,TH",
    "FREQ=MONTHLY;BYDAY=1TU,3TU,-1SA",
    " freq=weekly;byday=tu ",
  ])("accepts %s", (rule) => {
    expect(findRRuleProblem(rule)).toBeUndefined();
  });

  it.each([
    ["every tuesday", "invalid"],
    ["FREQ=WEEKLY;BYDAY=XX", "invalid"],
    ["FREQ=DAILY", "frequency"],
    ["FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29", "frequency"],
    ["FREQ=WEEKLY", "days"],
    ["FREQ=MONTHLY;BYDAY=TU", "weeks"],
    ["FREQ=WEEKLY;BYDAY=TU;INTERVAL=2", "counting"],
    ["FREQ=WEEKLY;BYDAY=TU;COUNT=3", "counting"],
    ["FREQ=WEEKLY;BYDAY=TU;UNTIL=20270201T000000Z", "counting"],
    ["FREQ=MONTHLY;BYDAY=9TU", "never"],
    ["FREQ=MONTHLY;BYDAY=1TU;BYMONTH=1,3,5,7,9,11", "indescribable"],
    ["FREQ=MONTHLY;BYMONTHDAY=15", "indescribable"],
  ])("refuses %s", (rule, problem) => {
    expect(findRRuleProblem(rule)).toBe(problem);
  });
});
