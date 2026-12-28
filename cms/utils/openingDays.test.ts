import { describe, expect, it } from "vitest";
import {
  getNextClosedDuring,
  getOpeningDays,
  getOpenings,
} from "./openingDays";

const day = (value: string) => `${value}T12:00:00.000Z`;

const getDays = (
  cafe: Omit<Parameters<typeof getOpeningDays>[0], "openingTimes">,
  from: string,
  until: string,
) =>
  getOpeningDays(
    {
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      ...cafe,
    },
    Temporal.PlainDate.from(from),
    Temporal.PlainDate.from(until),
  ).map(String);

describe("getOpeningDays", () => {
  it("follows the rule", () => {
    expect(getDays({}, "2027-01-01", "2027-01-15")).toEqual([
      "2027-01-05",
      "2027-01-12",
    ]);
  });

  it("only includes days between the start and end date", () => {
    expect(
      getDays(
        { startDate: day("2027-01-12"), endDate: day("2027-01-19") },
        "2027-01-01",
        "2027-02-01",
      ),
    ).toEqual(["2027-01-12", "2027-01-19"]);
  });

  it("is always closed on public holidays and New Year's Eve", () => {
    // 27 April 2027 is King's Day
    expect(getDays({}, "2027-04-20", "2027-05-04")).toEqual([
      "2027-04-20",
      "2027-05-04",
    ]);
    // 31 December 2030 is a Tuesday
    expect(getDays({}, "2030-12-24", "2030-12-31")).toEqual(["2030-12-24"]);
  });

  it("is closed during the chosen holidays", () => {
    const may = { closedDuring: { mayHolidays: true } };
    const summer = { closedDuring: { summerHolidays: true } };
    // The may holidays are from 24 April until 2 May 2027, the spring holidays from 20 until 28 February
    expect(getDays(may, "2027-02-16", "2027-03-02")).toHaveLength(3);
    expect(
      getDays(
        { closedDuring: { springHolidays: true } },
        "2027-02-16",
        "2027-03-02",
      ),
    ).toEqual(["2027-02-16", "2027-03-02"]);
    expect(getDays(summer, "2026-07-01", "2026-08-18")).toEqual(["2026-08-18"]);
    expect(
      getDays({ closedDuring: { ramadan: true } }, "2027-02-02", "2027-03-09"),
    ).toEqual(["2027-02-02", "2027-03-09"]);
  });

  it("is closed in a period, every year if that's chosen", () => {
    const period = { from: day("2026-08-01"), until: day("2026-08-31") };
    const once = { closedPeriods: [{ ...period, yearly: false }] };
    const yearly = { closedPeriods: [{ ...period, yearly: true }] };
    expect(getDays(once, "2026-08-01", "2026-08-31")).toEqual([]);
    expect(getDays(once, "2027-08-01", "2027-08-31")).toHaveLength(5);
    expect(getDays(yearly, "2027-08-01", "2027-08-31")).toEqual([]);
  });

  it("can be closed around the new year every year", () => {
    const closedPeriods = [
      { from: day("2026-12-20"), until: day("2027-01-10"), yearly: true },
    ];
    expect(getDays({ closedPeriods }, "2028-12-12", "2029-01-16")).toEqual([
      "2028-12-12",
      "2028-12-19",
      "2029-01-16",
    ]);
  });

  it("is open on extra dates, also when it's closed then", () => {
    expect(
      getDays(
        {
          closedPeriods: [{ from: day("2027-01-05") }],
          extraDates: [
            { date: day("2027-01-05") },
            { date: day("2027-01-07") },
            { date: day("2027-01-12") },
          ],
        },
        "2027-01-01",
        "2027-01-13",
      ),
    ).toEqual(["2027-01-05", "2027-01-07", "2027-01-12"]);
  });
});

describe("getOpenings", () => {
  const tuesdays = {
    rrule: "FREQ=WEEKLY;BYDAY=TU",
    startTime: "10:00",
    endTime: "12:00",
  };
  const saturdays = {
    rrule: "FREQ=WEEKLY;BYDAY=SA",
    startTime: "14:00",
    endTime: "16:00",
  };
  const get = (
    cafe: Partial<Parameters<typeof getOpenings>[0]>,
    from: string,
    until: string,
  ) =>
    getOpenings(
      { openingTimes: [tuesdays, saturdays], ...cafe },
      Temporal.PlainDate.from(from),
      Temporal.PlainDate.from(until),
    ).map(({ date, ...opening }) => ({ date: date.toString(), ...opening }));

  it("has the times of each opening time", () => {
    expect(get({}, "2027-01-05", "2027-01-09")).toMatchObject([
      { date: "2027-01-05", startTime: "10:00", endTime: "12:00" },
      { date: "2027-01-09", startTime: "14:00", endTime: "16:00" },
    ]);
  });

  it.each([
    ["2026-12-31", "FR", {}, undefined],
    ["2026-12-31", "TH", {}, "gesloten op: 12-31"],
    ["2027-04-27", "TU", {}, "tijdens vakantie: Koningsdag"],
    [
      "2027-02-23",
      "TU",
      { closedDuring: { springHolidays: true } },
      "tijdens schoolvakantie: Voorjaarsvakantie",
    ],
    [
      "2027-02-16",
      "TU",
      { closedDuring: { ramadan: true } },
      "tijdens Ramadan",
    ],
    [
      "2027-01-05",
      "TU",
      { closedPeriods: [{ from: day("2027-01-05") }] },
      "gesloten op: 2027-01-05",
    ],
    [
      "2027-08-03",
      "TU",
      {
        closedPeriods: [
          { from: day("2026-07-01"), until: day("2026-08-31"), yearly: true },
        ],
      },
      "gesloten op: 07-01 t/m 08-31 (elk jaar)",
    ],
  ])("says why it's closed on %s (%s)", (date, weekday, closed, cause) => {
    const openingTimes = [
      { ...tuesdays, rrule: `FREQ=WEEKLY;BYDAY=${weekday}` },
    ];
    const [opening] = get({ openingTimes, ...closed }, date, date);
    expect(opening?.closedCause).toBe(cause);
  });

  it("gives extra dates the times of the first opening time", () => {
    const extraDates = [{ date: day("2027-01-07") }];
    expect(get({ extraDates }, "2027-01-06", "2027-01-08")).toEqual([
      {
        date: "2027-01-07",
        startTime: "10:00",
        endTime: "12:00",
        isExtra: true,
      },
    ]);
  });

  it("gives extra dates their own times", () => {
    const extraDates = [
      { date: day("2027-01-07"), startTime: "18:00", endTime: "20:00" },
    ];
    expect(get({ extraDates }, "2027-01-06", "2027-01-08")).toMatchObject([
      { date: "2027-01-07", startTime: "18:00", endTime: "20:00" },
    ]);
  });

  it.each([
    ["18:00", "20:00", ["10:00 - 12:00", "18:00 - 20:00"]],
    ["12:00", "14:00", ["10:00 - 12:00", "12:00 - 14:00"]],
    ["10:00", "16:00", ["10:00 - 16:00"]],
    ["09:00", "11:00", ["09:00 - 11:00"]],
  ])(
    "adds an extra date from %s until %s to a regular day, or replaces the times it overlaps",
    (startTime, endTime, expected) => {
      const extraDates = [{ date: day("2027-01-05"), startTime, endTime }];
      expect(
        get({ extraDates }, "2027-01-05", "2027-01-05").map(
          (opening) => `${opening.startTime} - ${opening.endTime}`,
        ),
      ).toEqual(expected);
    },
  );

  it("doesn't list an extra date twice when it's already open", () => {
    const extraDates = [{ date: day("2027-01-05") }];
    expect(get({ extraDates }, "2027-01-05", "2027-01-05")).toMatchObject([
      { date: "2027-01-05", isExtra: false },
    ]);
  });
});

describe("getNextClosedDuring", () => {
  it.each([
    ["before it starts", "2026-12-18", "2026-12-19"],
    ["on the last day", "2027-01-03", "2026-12-19"],
    ["once it's over", "2027-01-04", "2027-12-25"],
  ])("finds the Christmas holidays %s", (_, today, startDate) => {
    expect(
      getNextClosedDuring("christmasHolidays", Temporal.PlainDate.from(today))
        ?.startDate,
    ).toBe(startDate);
  });

  it("finds nothing after the last dates we have", () => {
    expect(
      getNextClosedDuring("ramadan", Temporal.PlainDate.from("2100-01-01")),
    ).toBeUndefined();
  });
});
