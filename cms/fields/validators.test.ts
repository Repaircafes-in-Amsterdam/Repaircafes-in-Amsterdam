import type { TextFieldSingleValidation } from "payload";
import { describe, expect, it } from "vitest";
import {
  endTime,
  facebook,
  formatPostcode,
  instagram,
  orgPage,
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
  it.each([
    "https://example.com/a?b=c",
    "http://example.com",
    "https://www.facebook.com/profile.php?id=1",
  ])("accepts %s", (value) => {
    expect(url(value, options())).toBe(true);
  });

  it.each([
    "example.com",
    "@example",
    "javascript:alert(1)",
    "https://",
    "https://example",
    "https://example.com https://example.org",
  ])("refuses %s", (value) => {
    expect(url(value, options())).toMatch(/like https/);
  });

  it("can only be empty when it isn't required", () => {
    expect(url("", options({ required: false }))).toBe(true);
    expect(url("", options())).toBe("validation:required");
  });
});

describe("instagram and facebook", () => {
  it("accept pages on their own site", () => {
    expect(instagram("https://instagram.com/example", options())).toBe(true);
    expect(instagram("https://www.instagram.com/a.b/", options())).toBe(true);
    expect(
      facebook("https://www.facebook.com/profile.php?id=1", options()),
    ).toBe(true);
    expect(facebook("https://m.facebook.com/groups/1/", options())).toBe(true);
  });

  it.each([
    "https://example.com/instagram.com",
    "https://notinstagram.com/example",
    "https://instagram.com.example.org/example",
    "https://www.facebook.com/example",
    "https://www.instagram.com/",
    "instagram.com/example",
    "@example",
  ])("instagram refuses %s", (value) => {
    expect(instagram(value, options())).toBe("Enter a link to Instagram");
  });

  it("facebook refuses other sites", () => {
    expect(facebook("https://www.instagram.com/example", options())).toBe(
      "Enter a link to Facebook",
    );
  });

  it("can be empty", () => {
    expect(instagram("", options({ required: false }))).toBe(true);
  });
});

describe("orgPage", () => {
  it.each([
    "https://www.repaircafe.org/cafe/repair-cafe-diemen",
    "https://www.repaircafe.org/en/cafe/repair-cafe-diemen/",
  ])("accepts %s", (value) => {
    expect(orgPage(value, options())).toBe(true);
  });

  it.each([
    "https://www.repaircafe.org/",
    "https://www.repaircafe.org/cafe/",
    "https://example.com/cafe/repair-cafe-diemen",
    "www.repaircafe.org/cafe/repair-cafe-diemen",
  ])("refuses %s", (value) => {
    expect(orgPage(value, options())).toMatch(/café's page/);
  });

  it("can be empty", () => {
    expect(orgPage(null, options({ required: false }))).toBe(true);
  });
});
