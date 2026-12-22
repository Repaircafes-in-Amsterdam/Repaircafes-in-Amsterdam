import { expect, test } from "vitest";
import { Holiday } from "@/app/types";
import ramadanData from "@/data/data/ramadan-data.json";
import findHoliday from "./findHoliday";

const holidays: Holiday[] = [
  { name: "A", startDate: "2024-07-01", endDate: "2024-07-31" },
  { name: "B", startDate: "2024-08-01", endDate: "2024-08-31" },
  { name: "C", startDate: "2024-09-01", endDate: "2024-09-01" },
  { name: "D", startDate: "2024-12-15", endDate: "2025-01-15" },
];

test("should return the first holiday during provided date", () => {
  const tests: [string, string | undefined][] = [
    ["2024-07-15", "A"],
    ["2024-08-01", "B"],
    ["2024-08-31", "B"],
    ["2024-09-01", "C"],
    ["2024-12-15", "D"],
    ["2025-01-15", "D"],
    ["2025-01-17", undefined],
  ];
  for (const test of tests) {
    const date = Temporal.PlainDate.from(test[0]);
    expect(findHoliday(date, holidays)?.name).toBe(test[1]);
  }
});

test("should include the first and last day of Ramadan", () => {
  for (const { startDate, endDate } of ramadanData) {
    const first = Temporal.PlainDate.from(startDate);
    const last = Temporal.PlainDate.from(endDate);
    expect(findHoliday(first.subtract({ days: 1 }), ramadanData)).toBe(
      undefined,
    );
    expect(findHoliday(first, ramadanData)).toBeDefined();
    expect(findHoliday(last, ramadanData)).toBeDefined();
    expect(findHoliday(last.add({ days: 1 }), ramadanData)).toBe(undefined);
  }
});
