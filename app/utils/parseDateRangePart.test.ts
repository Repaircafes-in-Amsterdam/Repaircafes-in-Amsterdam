import parseDateRangePart from "./parseDateRangePart";
import { expect, it } from "vitest";

const year = 2024;

const tests = [
  ["YYYY-MM-DD", "2024-05-23", "2024-05-23", "2024-05-23"],
  ["YYYY-MM-DD", "2025-05-23", "2025-05-23", "2025-05-23"],
  ["MM-DD", "05-23", "2024-05-23", "2024-05-23"],
  ["YYYY-MM", "2025-02", "2025-02-01", "2025-02-28"],
  ["MM", "02", "2024-02-01", "2024-02-29"],
  ["YYYY", "2025", "2025-01-01", "2025-12-31"],
];

for (const [format, part, start, end] of tests) {
  it(`parses ${format} format (${part})`, () => {
    const range = parseDateRangePart(part, year);
    expect(range?.start.toString()).toBe(start);
    expect(range?.end.toString()).toBe(end);
  });
}

it("returns null for invalid formats", () => {
  for (const part of ["invalid", "", "5", "13", "02-30", "2024-5-1"]) {
    expect(parseDateRangePart(part, year)).toBeNull();
  }
});
