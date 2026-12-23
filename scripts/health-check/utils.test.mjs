import { describe, expect, it } from "vitest";
import {
  decodeCloudflareEmail,
  findClosureLines,
  findMentionedHolidays,
  findRepairText,
  findSpamSigns,
  findTimeRanges,
  findWeekdays,
  getRuleDays,
  getSite,
  getTimeRanges,
  getYearRange,
  getYearsInactive,
  isSameAddress,
  normalizeLink,
} from "./utils.mjs";

describe("findTimeRanges", () => {
  it.each([
    [
      "Iedere donderdag tussen 10:00 en 12:00 (vanaf 20-5-2021)",
      ["10:00-12:00"],
    ],
    ["van 12.30u tot 15.00u (tot 14.45u inloop)", ["12:30-15:00"]],
    ["van 15 tot 18 uur", ["15:00-18:00"]],
    ["Di 10:30 - 12:00 | Za 14:00 – 16:00 uur", ["10:30-12:00", "14:00-16:00"]],
    ["9:30-12:00", ["09:30-12:00"]],
    ["groepen van 1 - 3 personen, 22-12-2026", []],
    ["bel 020 - 737 0356", []],
  ])("%s", (text, expected) => expect(findTimeRanges(text)).toEqual(expected));
});

it("reads our own times and days", () => {
  expect(
    getTimeRanges({
      startTime: ["9:30", "14:00"],
      endTime: ["12:00", "16:00"],
    }),
  ).toEqual(["09:30-12:00", "14:00-16:00"]);
  expect(
    getRuleDays([
      "FREQ=MONTHLY;BYDAY=1WE,-1SA",
      "FREQ=WEEKLY;BYDAY=SA;INTERVAL=1",
    ]),
  ).toEqual(["WE", "SA"]);
  expect(findWeekdays("Elke 1e woensdag en laatste zaterdag")).toEqual([
    "WE",
    "SA",
  ]);
});

it("compares links, sites and addresses", () => {
  expect(getSite("https://www.dock.nl/a")).toBe(getSite("http://dock.nl"));
  expect(normalizeLink("https://www.repaircafe.org/en/cafe/x/")).toBe(
    "repaircafe.org/cafe/x",
  );
  expect(
    isSameAddress(
      "Johan van Hasseltkade 225-b",
      "Johan van Hasseltkade 225b, 1032 LP",
    ),
  ).toBe(true);
  expect(
    isSameAddress(
      "Rijnstraat 115",
      "Huis van de Wijk, Rijnstraat 115, 1079 HA Amsterdam",
    ),
  ).toBe(true);
  expect(
    isSameAddress("Zonneplein 19", "Zonneplein 11, 1033 EJ Amsterdam"),
  ).toBe(false);
  expect(
    isSameAddress("Lutmastraat 61a", "Lutmastraat, Amsterdam"),
  ).toBeUndefined();
});

it("recognizes obvious spam only", () => {
  expect(findSpamSigns("Situs Slot Gacor", "")).toHaveLength(1);
  expect(findSpamSigns("x", "ดูหน้า".repeat(100))).toHaveLength(1);
  expect(
    findSpamSigns("Repair Café", "Boek een slot, tot slot: elke dinsdag open"),
  ).toEqual([]);
});

it("finds closure lines and the text around repairs", () => {
  expect(findClosureLines("Welkom\nTijdelijk gesloten. Terug in 2027")).toEqual(
    ["Tijdelijk gesloten. Terug in 2027"],
  );
  expect(
    findRepairText("Yoga\n9:00-10:00\na\nb\nc\nd\ne\nRepair Café\n10:00-12:00"),
  ).toBe("a\nb\nc\nd\ne\nRepair Café\n10:00-12:00");
});

it("decodes hidden email addresses", () => {
  const key = 0x42;
  const encoded = [key, ..."a@b.nl".split("").map((c) => c.charCodeAt(0) ^ key)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  expect(decodeCloudflareEmail(encoded)).toBe("a@b.nl");
});

it("reads the last activity on repaircafe.org", () => {
  expect(getYearsInactive("Actief 1 jaar, 3 maanden geleden")).toBe(1.25);
  expect(getYearsInactive("Active 3 months, 1 week ago")).toBe(0.25);
  expect(getYearsInactive("")).toBeUndefined();
});

it("reads closed ranges with a year", () => {
  const read = (range) => {
    const { from, to } = getYearRange(range);
    return `${from} ${to}`;
  };
  expect(read("2026")).toBe("2026-01-01 2026-12-31");
  expect(read("2026-02:2026-03")).toBe("2026-02-01 2026-03-31");
  expect(read("2026-12-24")).toBe("2026-12-24 2026-12-24");
  expect(getYearRange("12-24:12-31")).toBeUndefined();
});

it("recognizes loosely written holidays", () => {
  expect(findMentionedHolidays("Kerst, oud- en nieuwjaar.")).toEqual([
    "Kerstvakantie",
  ]);
  expect(findMentionedHolidays("In de zomervakantie en met kerst")).toEqual([
    "Kerstvakantie",
    "Zomervakantie",
  ]);
  expect(findMentionedHolidays("Feestdagen")).toEqual([]);
});
