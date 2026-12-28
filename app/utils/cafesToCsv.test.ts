import { parse } from "csv-parse/sync";
import { describe, expect, it } from "vitest";
import type { Cafe } from "@/cms/payload-types";
import { cafesToCsv } from "./cafesToCsv";
import createTestCafe from "./createTestCafe";

const getRow = (options: Partial<Cafe>, lang?: string) => {
  const cafe = createTestCafe(options);
  const csv = cafesToCsv(
    {
      nl: [{ ...cafe, open: "Elke dinsdag", closedText: "Zomer" }],
      en: [{ ...cafe, open: "Every Tuesday", closedText: "Summer" }],
    },
    lang,
  );
  return parse<Record<string, string>>(csv, { columns: true })[0];
};

describe("cafesToCsv", () => {
  it("has a column per language", () => {
    expect(getRow({})).toMatchObject({
      open_nl: "Elke dinsdag",
      open_en: "Every Tuesday",
      closed_nl: "Zomer",
      closed_en: "Summer",
    });
  });

  it("only has the requested language", () => {
    const row = getRow({}, "en");
    expect(row).toMatchObject({ open: "Every Tuesday", closed: "Summer" });
    expect(row).not.toHaveProperty("open_nl");
  });

  it("ignores an unknown language", () => {
    expect(getRow({}, "xx")).toHaveProperty("open_nl", "Elke dinsdag");
  });

  it("has a line per opening time", () => {
    const row = getRow({
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
        { rrule: "FREQ=WEEKLY;BYDAY=TH", startTime: "14:00", endTime: "16:00" },
      ],
    });
    expect(row).toMatchObject({
      rrule: "FREQ=WEEKLY;BYDAY=TU\nFREQ=WEEKLY;BYDAY=TH",
      startTime: "10:00\n14:00",
      endTime: "12:00\n16:00",
    });
  });

  it("keeps empty fields empty, and always says if it's confirmed", () => {
    expect(getRow({ email: null, verified: null })).toMatchObject({
      email: "",
      website: "",
      verified: "false",
    });
  });

  it("leaves out fields that aren't in the list", () => {
    const row = getRow({ internal: { notes: "secret" } });
    expect(JSON.stringify(row)).not.toMatch(/internal|notes|secret/);
  });
});
