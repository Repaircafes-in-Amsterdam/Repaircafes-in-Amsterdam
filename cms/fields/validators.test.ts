import type { TextFieldSingleValidation } from "payload";
import { describe, expect, it } from "vitest";
import {
  endTime,
  formatPostcode,
  postcode,
  time,
  url,
  withSibling,
} from "./validators";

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

describe("withSibling", () => {
  const validate = withSibling("startTime", endTime);

  it("needs both times or neither", () => {
    const optional = { required: false };
    expect(validate("", options(optional))).toMatch(/both/);
    expect(validate("", options({ ...optional, startTime: "" }))).toBe(true);
    expect(validate("12:00", options(optional))).toBe(true);
  });

  it("still checks the time itself", () => {
    expect(validate("09:00", options())).toMatch(/after the start/);
  });
});

describe("postcode", () => {
  it.each(["1012 AB", "1012AB", "1012 ab"])("accepts %s", (value) => {
    expect(postcode(value, options())).toBe(true);
    expect(formatPostcode(value)).toBe("1012 AB");
  });

  it("refuses anything else", () => {
    expect(postcode("1012", options())).toBe("Enter a postcode like 1012 AB");
    expect(postcode("Amsterdam", options())).toMatch(/postcode/);
  });

  it("leaves anything else as it is", () => {
    expect(formatPostcode("1012")).toBe("1012");
    expect(formatPostcode(null)).toBe(null);
  });
});

describe("url", () => {
  it("only accepts web links", () => {
    expect(url("https://example.com/a?b=c", options())).toBe(true);
    expect(url("example.com", options())).toMatch(/https/);
    expect(url("javascript:alert(1)", options())).toMatch(/https/);
  });
});
