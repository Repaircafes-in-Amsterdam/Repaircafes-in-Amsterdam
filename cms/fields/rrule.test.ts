import { describe, expect, it } from "vitest";
import cafes from "@/data/data/cafes.json";
import { findRRuleProblem } from "./rrule";

describe("findRRuleProblem", () => {
  it("accepts all current rules", () => {
    for (const rule of cafes.flatMap(({ rrule }) => rrule))
      expect(findRRuleProblem(rule), rule).toBeUndefined();
  });

  it.each([
    "FREQ=MONTHLY;BYDAY=1TU;BYMONTH=1,3,5,7,9,11",
    "FREQ=MONTHLY;BYMONTHDAY=15",
    "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29",
  ])("accepts %s", (rule) => {
    expect(findRRuleProblem(rule)).toBeUndefined();
  });

  it.each([
    ["every tuesday", "invalid"],
    ["FREQ=WEEKLY;BYDAY=XX", "invalid"],
    ["FREQ=DAILY", "frequency"],
    ["FREQ=WEEKLY", "days"],
    ["FREQ=WEEKLY;BYDAY=TU;INTERVAL=2", "counting"],
    ["FREQ=WEEKLY;BYDAY=TU;COUNT=3", "counting"],
    ["FREQ=WEEKLY;BYDAY=TU;UNTIL=20270201T000000Z", "counting"],
    ["FREQ=MONTHLY;BYDAY=9TU", "never"],
  ])("refuses %s", (rule, problem) => {
    expect(findRRuleProblem(rule)).toBe(problem);
  });
});
