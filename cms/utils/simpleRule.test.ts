import { describe, expect, it } from "vitest";
import cafes from "@/data/data/cafes.json";
import { findRRuleProblem } from "../fields/rrule";
import { formatSimpleRule, parseSimpleRule } from "./simpleRule";

const weekly = { frequency: "weekly", positions: [] };
const monthly = { frequency: "monthly", positions: [] };

describe("parseSimpleRule", () => {
  it.each([
    [undefined, weekly],
    ["", weekly],
    ["FREQ=WEEKLY;BYDAY=TU", { ...weekly, weekday: "TU" }],
    [" freq=weekly;interval=1;byday=tu ", { ...weekly, weekday: "TU" }],
    [
      "FREQ=MONTHLY;BYDAY=-1SA,1SA",
      { ...monthly, weekday: "SA", positions: [1, -1] },
    ],
    [
      "FREQ=MONTHLY;BYSETPOS=2;BYDAY=SA",
      { ...monthly, weekday: "SA", positions: [2] },
    ],
  ])("parses %s", (rrule, expected) => {
    expect(parseSimpleRule(rrule)).toEqual(expected);
  });

  it.each([
    "FREQ=WEEKLY;BYDAY=TU,SA",
    "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU",
    "FREQ=MONTHLY;BYDAY=1WE,-1SA",
    "FREQ=MONTHLY;BYDAY=5TU",
    "FREQ=MONTHLY;BYDAY=XX",
    "FREQ=MONTHLY;BYSETPOS=5",
    "FREQ=MONTHLY;BYMONTHDAY=15",
    "every tuesday",
  ])("doesn't change the meaning of %s", (rrule) => {
    expect(parseSimpleRule(rrule)).toBeUndefined();
  });

  it("supports the rules of most Repair Cafés", () => {
    const rules = cafes.flatMap(({ rrule }) => rrule);
    const simple = rules.filter((rrule) => parseSimpleRule(rrule));
    expect(simple.length / rules.length).toBeGreaterThan(0.9);
  });
});

describe("formatSimpleRule", () => {
  it.each([
    "FREQ=WEEKLY;BYDAY=WE",
    "FREQ=MONTHLY;BYDAY=1TU,3TU",
    "FREQ=MONTHLY;BYDAY=2SA,-1SA",
  ])("gives back %s", (rrule) => {
    expect(formatSimpleRule(parseSimpleRule(rrule)!)).toBe(rrule);
  });

  it.each([
    ["FREQ=WEEKLY", "days"],
    ["FREQ=MONTHLY", "days"],
    ["FREQ=MONTHLY;BYSETPOS=1,-1", "days"],
    ["FREQ=MONTHLY;BYDAY=TU", "weeks"],
  ])("remembers what is filled in with %s, but it's refused", (rrule, why) => {
    expect(formatSimpleRule(parseSimpleRule(rrule)!)).toBe(rrule);
    expect(findRRuleProblem(rrule)).toBe(why);
  });
});
