import { describe, expect, it } from "vitest";
import { previewOpenings } from "./previewOpenings";

const day = (value: string) => `${value}T12:00:00.000Z`;
const today = Temporal.PlainDate.from("2027-04-15");
const tuesdays = {
  rrule: "FREQ=WEEKLY;BYDAY=TU",
  startTime: "10:00",
  endTime: "12:00",
};

const preview = (
  cafe: Parameters<typeof previewOpenings>[0],
  language = "nl",
) => previewOpenings(cafe, language, today);

describe("previewOpenings", () => {
  it("has the open, closed and extra days in order", () => {
    const { openings } = preview({
      openingTimes: [tuesdays],
      closedPeriods: [{ from: day("2027-05-04") }],
      extraDates: [{ date: day("2027-04-22") }],
    });
    expect(openings.slice(0, 4)).toEqual([
      {
        day: "dinsdag 20 april 2027",
        shortDay: "di 20 apr",
        time: "10:00 - 12:00",
        isExtra: false,
      },
      {
        day: "donderdag 22 april 2027",
        shortDay: "do 22 apr",
        time: "10:00 - 12:00",
        isExtra: true,
      },
      {
        day: "dinsdag 27 april 2027",
        shortDay: "di 27 apr",
        time: "10:00 - 12:00",
        closedCause: "tijdens vakantie: Koningsdag",
        isExtra: false,
      },
      {
        day: "dinsdag 4 mei 2027",
        shortDay: "di 4 mei",
        time: "10:00 - 12:00",
        closedCause: "gesloten op: 2027-05-04",
        isExtra: false,
      },
    ]);
  });

  it("has the own times of an extra date, next to the regular ones", () => {
    const { openings } = preview({
      openingTimes: [tuesdays],
      extraDates: [
        { date: day("2027-04-20"), startTime: "14:00", endTime: "17:00" },
      ],
    });
    expect(openings.slice(0, 2)).toMatchObject([
      { day: "dinsdag 20 april 2027", time: "10:00 - 12:00", isExtra: false },
      { day: "dinsdag 20 april 2027", time: "14:00 - 17:00", isExtra: true },
    ]);
  });

  it("writes the days in the language of the admin", () => {
    const { openings } = preview({ openingTimes: [tuesdays] }, "en");
    expect(openings[0].day).toMatch(/^Tuesday,? 20 April 2027$/);
  });

  it("leaves out rows that aren't filled in or right yet", () => {
    const row = (rrule: string) => ({ ...tuesdays, rrule });
    expect(preview({ openingTimes: [row("")] })).toEqual({
      openings: [],
      hasInvalidRule: false,
    });
    const { openings, hasInvalidRule } = preview({
      openingTimes: [row("FREQ=WEE"), row(" freq=weekly;byday=tu ")],
      closedPeriods: [{ from: "" }],
      extraDates: [{ date: "" }],
    });
    expect(hasInvalidRule).toBe(true);
    expect(openings[0].day).toBe("dinsdag 20 april 2027");
  });

  it("accepts lists without rows, like the form of the admin has them", () => {
    const none = 0 as unknown as [];
    expect(
      preview({ openingTimes: none, closedPeriods: none, extraDates: none })
        .openings,
    ).toEqual([]);
  });
});
