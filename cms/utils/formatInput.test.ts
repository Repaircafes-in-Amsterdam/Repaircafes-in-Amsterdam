import { describe, expect, it } from "vitest";
import { formatLink, formatPostcode, formatTime } from "./formatInput";

describe("formatTime", () => {
  it.each([
    ["09:30", "09:30"],
    ["9:30", "09:30"],
    [" 9.30 ", "09:30"],
    ["9u30", "09:30"],
    ["930", "09:30"],
    ["0930", "09:30"],
    ["9:30 uur", "09:30"],
    ["9", "09:00"],
    ["9 uur", "09:00"],
    ["13", "13:00"],
    ["1330", "13:30"],
    ["0:00", "00:00"],
  ])("turns %s into %s", (value, time) => {
    expect(formatTime(value)).toBe(time);
  });

  it.each(["24:00", "10:60", "9:3", "93", "half tien", "10:00-12:00", ""])(
    "leaves %s as it is",
    (value) => {
      expect(formatTime(value)).toBe(value);
    },
  );

  it("leaves an empty field as it is", () => {
    expect(formatTime(null)).toBe(null);
  });
});

describe("formatPostcode", () => {
  it.each(["1012 AB", "1012AB", " 1012 ab "])("formats %s", (value) => {
    expect(formatPostcode(value)).toBe("1012 AB");
  });

  it("leaves anything else as it is", () => {
    expect(formatPostcode("1012")).toBe("1012");
    expect(formatPostcode(null)).toBe(null);
  });
});

describe("formatLink", () => {
  it.each([
    ["naam.nl", "https://naam.nl"],
    [" www.naam.nl ", "https://www.naam.nl"],
    ["instagram.com/naam?a=b:c", "https://instagram.com/naam?a=b:c"],
  ])("adds https:// to %s", (value, link) => {
    expect(formatLink(value)).toBe(link);
  });

  it.each([
    "https://naam.nl",
    "http://naam.nl",
    "info@naam.nl",
    "mailto:info@naam.nl",
    "javascript:a.b",
    "@naam",
    "naam",
    "naam.nl en ander.nl",
    "",
  ])("leaves %s as it is", (value) => {
    expect(formatLink(value)).toBe(value);
  });

  it("leaves an empty field as it is", () => {
    expect(formatLink(null)).toBe(null);
  });
});
