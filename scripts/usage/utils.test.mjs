import { describe, expect, it } from "vitest";
import {
  getLevel,
  getMonthlyPace,
  getNeonRows,
  getVercelRows,
  isDurationUnknown,
} from "./utils.mjs";

const allowance = (metric, used) => ({
  name: metric,
  metric,
  used,
  limit: 1000,
  unit: "requests",
});

it("extrapolates to a month, but not from a day or less", () => {
  expect(getMonthlyPace(7, 7)).toBe(30);
  expect(getMonthlyPace(7, 1)).toBeUndefined();
  expect(getMonthlyPace(0, 0)).toBeUndefined();
});

describe("getLevel", () => {
  it.each([
    [{ used: 49 }, "ok"],
    [{ used: 50 }, "watch"],
    [{ used: 80 }, "act"],
    [{ used: 10, expected: 60 }, "watch"],
    [{ used: 10, expected: 200 }, "act"],
    // Quieter lately, but the limit is still close
    [{ used: 90, expected: 5 }, "act"],
  ])("%o is %s", (row, expected) =>
    expect(getLevel({ limit: 100, ...row })).toBe(expected),
  );
});

it("uses the last week of Vercel for the pace", () => {
  const [row, unknown] = getVercelRows(
    { allowances: [allowance("a", 100), allowance("b", 5)] },
    { allowances: [allowance("a", 70)] },
  );
  expect(row).toMatchObject({ used: 100, limit: 1000, expected: 300 });
  expect(unknown.expected).toBeUndefined();
});

it("knows when Vercel doesn't count the duration of functions", () => {
  const get = (invocations, cpu) =>
    isDurationUnknown({
      allowances: [
        allowance("function_invocations", invocations),
        allowance("fluid_cpu_duration", cpu),
      ],
    });
  expect(get(100, 0)).toBe(true);
  expect(get(100, 0.1)).toBe(false);
  expect(get(0, 0)).toBe(false);
});

it("leaves out what Vercel doesn't count", () => {
  const getNames = (cpu) => {
    const usage = {
      allowances: [
        allowance("function_invocations", 100),
        allowance("fluid_cpu_duration", cpu),
      ],
    };
    return getVercelRows(usage, usage).map(({ name }) => name);
  };
  expect(getNames(0)).toEqual(["function_invocations"]);
  expect(getNames(1)).toHaveLength(2);
});

it("reads the limits of Neon", () => {
  const [compute, transfer, storage] = getNeonRows(
    {
      consumption_period_start: "2027-01-01T00:00:00Z",
      compute_time_seconds: 36000,
      data_transfer_bytes: 1e9,
      branch_logical_size_limit_bytes: 1024 ** 3,
    },
    [{ logical_size: 1024 ** 3 / 2 }, { logical_size: 1024 }, {}],
    Date.parse("2027-01-11T00:00:00Z"),
  );
  expect(compute).toMatchObject({ used: 10, limit: 100, expected: 30 });
  expect(transfer).toMatchObject({ used: 1, limit: 5, expected: 3 });
  expect(storage).toMatchObject({ used: 0.5, limit: 1 });
  expect(storage.expected).toBeUndefined();
});
