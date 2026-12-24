import { describe, expect, it } from "vitest";
import convertCafe, { type CafeRow } from "./convertCafe";

// Made up, the real rows have private details
const row: CafeRow = {
  "Naam Repair Café": " Voorbeeld ",
  Adres: "Voorbeeldstraat 1",
  Postcode: "1012AB",
  Stadsdeel: "Oost",
  "https://medium.com/rules": "FREQ=WEEKLY;BYDAY=TU\nFREQ=WEEKLY;BYDAY=SA",
  Starttijd: "9:30\n14:00",
  Eindtijd: "12:00\n16:00",
  "Wanneer gesloten": "Zomervakantie",
  "en:Wanneer gesloten": "Summer vacation",
  "Gesloten periodes": "2026-05-05",
  Uitzonderingen: "",
  "Publieke email": "public@example.test",
  "On website": "TRUE",
  Verified: "TRUE",
  "Has flyers": "TRUE",
  Hulp: "Zoekt vrijwilligers",
  Notes: "Gebeld",
  "Contactpersoon 1": "Voorbeeld Persoon",
  "e-mail": "private@example.test",
  Telefoonnr: "",
  "Contactpersoon 2": "Tweede Persoon",
  "Telefoonnr 2": "020 000 0000",
};

describe("convertCafe", () => {
  it("converts a row", () => {
    const { data, texts, isPublished } = convertCafe(row);
    expect(isPublished).toBe(true);
    expect(data).toMatchObject({
      name: "Voorbeeld",
      city: "Amsterdam",
      district: "Oost",
      email: "public@example.test",
      verified: true,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "09:30", endTime: "12:00" },
        { rrule: "FREQ=WEEKLY;BYDAY=SA", startTime: "14:00", endTime: "16:00" },
      ],
      closedDuring: { summerHolidays: true, mayHolidays: false },
      closedPeriods: [{ from: "2026-05-05T12:00:00.000Z" }],
    });
    expect(texts.nl.closedText).toBe("Zomervakantie");
    expect(texts.en.closedText).toBe("Summer vacation");
  });

  it("keeps private details in the internal fields", () => {
    const { data, texts } = convertCafe(row);
    const { internal, ...publicData } = data;
    expect(internal).toEqual({
      requests: "Zoekt vrijwilligers",
      notes: "Gebeld\n\nHas flyers",
      contact:
        "Voorbeeld Persoon\nprivate@example.test\n\nTweede Persoon\n020 000 0000",
    });
    expect(JSON.stringify([publicData, texts])).not.toMatch(
      /private|Persoon|020|Gebeld|vrijwilligers/,
    );
  });

  it("only mentions flyers when they have them", () => {
    const { data } = convertCafe({ ...row, "Has flyers": "FALSE" });
    expect(data.internal.notes).toBe("Gebeld");
  });

  it("leaves out rules the CMS can't handle", () => {
    const { data, skippedRules } = convertCafe({
      ...row,
      "https://medium.com/rules": "FREQ=MONTHLY;BYDAY=3SU;INTERVAL=2",
    });
    expect(data.openingTimes).toEqual([]);
    expect(skippedRules).toEqual(["FREQ=MONTHLY;BYDAY=3SU;INTERVAL=2"]);
  });

  it("hides cafés that aren't on the website", () => {
    expect(convertCafe({ ...row, "On website": "" }).isPublished).toBe(false);
  });

  it("knows the towns around Amsterdam", () => {
    const { data } = convertCafe({ ...row, Stadsdeel: "Duivendrecht" });
    expect(data).toMatchObject({ city: "Duivendrecht", district: undefined });
  });
});
