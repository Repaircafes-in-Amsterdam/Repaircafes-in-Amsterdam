import { describe, expect, it } from "vitest";
import {
  decodeCloudflareEmail,
  findClosureLines,
  findMentionedHolidays,
  findRepairText,
  findSpamSigns,
  findTimeRanges,
  findWeekdays,
  getLinks,
  getPeriodDays,
  getRuleDays,
  getSite,
  getTimeRanges,
  getYearsInactive,
  isSameAddress,
  normalizeLink,
  toDay,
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
    getTimeRanges([
      { startTime: "09:30", endTime: "12:00" },
      { startTime: "14:00", endTime: "16:00" },
      { startTime: "09:30", endTime: "12:00" },
    ]),
  ).toEqual(["09:30-12:00", "14:00-16:00"]);
  expect(
    getRuleDays([
      { rrule: "FREQ=MONTHLY;BYDAY=1WE,-1SA" },
      { rrule: "FREQ=WEEKLY;BYDAY=SA;INTERVAL=1" },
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

it("reads the days of the CMS", () => {
  const from = "2026-12-24T12:00:00.000Z";
  const until = "2026-12-31T12:00:00.000Z";
  expect(toDay(from)).toBe("2026-12-24");
  expect(getPeriodDays({ from, until, yearly: false })).toEqual({
    from: "2026-12-24",
    to: "2026-12-31",
  });
  expect(getPeriodDays({ from, until: null })).toEqual({
    from: "2026-12-24",
    to: "2026-12-24",
  });
  expect(getPeriodDays({ from, until, yearly: true })).toBeUndefined();
});

it("only lists the links that are filled in", () => {
  expect(
    getLinks({
      name: "Test",
      orgPage: "https://www.repaircafe.org/cafe/test/",
      website: "",
      instagram: null,
      facebook: "https://www.facebook.com/test",
    }),
  ).toEqual({
    orgPage: "https://www.repaircafe.org/cafe/test/",
    facebook: "https://www.facebook.com/test",
  });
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
