import type { TextFieldSingleValidation } from "payload";
import { describe, expect, it } from "vitest";
import { endTime, time, url } from "./validators";

type Options = Parameters<TextFieldSingleValidation>[1];

const options = ({ required = true, startTime = "10:00" } = {}) =>
  ({
    required,
    siblingData: { startTime },
    req: { i18n: { language: "en" }, t: (key: string) => key },
  }) as unknown as Options;

describe("time", () => {
  it.each(["00:00", "09:30", "23:59"])("accepts %s", (value) => {
    expect(time(value, options())).toBe(true);
  });

  it.each(["9:30", "24:00", "10:60", "10.00", "10:00 "])(
    "refuses %s",
    (value) => {
      expect(time(value, options())).toBe("Enter a time like 09:30");
    },
  );

  it("can only be empty when it isn't required", () => {
    expect(time("", options({ required: false }))).toBe(true);
    expect(time("", options())).toBe("validation:required");
  });
});

describe("endTime", () => {
  it("has to be after the start time", () => {
    expect(endTime("12:00", options())).toBe(true);
    expect(endTime("10:00", options())).toMatch(/after the start/);
    expect(endTime("09:00", options())).toMatch(/after the start/);
  });
});

describe("url", () => {
  it("only accepts web links", () => {
    expect(url("https://example.com/a?b=c", options())).toBe(true);
    expect(url("example.com", options())).toMatch(/https/);
    expect(url("javascript:alert(1)", options())).toMatch(/https/);
  });
});
