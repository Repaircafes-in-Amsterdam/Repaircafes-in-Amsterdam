import { describe, expect, it } from "vitest";
import { splitWebsiteStatus } from "../utils/splitWebsiteStatus";
import { describeWebsiteStatus } from "./websiteStatus";

const today = Temporal.PlainDate.from("2027-01-15");
const day = (value: string) => `${value}T12:00:00.000Z`;
const describeStatus = (
  dates: { startDate?: string; endDate?: string } = {},
  { hasDraft = false, language = "en" } = {},
) =>
  describeWebsiteStatus(
    { _status: "published", ...dates },
    hasDraft,
    language,
    today,
  );

describe("describeWebsiteStatus", () => {
  it("needs to be published", () => {
    expect(describeWebsiteStatus(undefined, true, "en", today)).toBe(
      "No, not published",
    );
    expect(describeWebsiteStatus({ _status: "draft" }, true, "nl", today)).toBe(
      "Nee, niet gepubliceerd",
    );
    expect(describeStatus()).toBe("Yes");
  });

  it("follows the start and end date, including those days", () => {
    expect(describeStatus({ startDate: day("2027-01-15") })).toBe("Yes");
    expect(describeStatus({ startDate: day("2027-03-01") })).toBe(
      "No, starts on 1 March 2027",
    );
    expect(describeStatus({ endDate: day("2027-01-15") })).toBe(
      "Yes, until 15 January 2027",
    );
    expect(describeStatus({ endDate: day("2027-01-14") })).toBe(
      "No, stopped after 14 January 2027",
    );
  });

  it("mentions unpublished changes", () => {
    expect(describeStatus({}, { hasDraft: true, language: "nl" })).toBe(
      "Ja (met ongepubliceerde wijzigingen)",
    );
  });
});

describe("splitWebsiteStatus", () => {
  const split = (...args: Parameters<typeof describeStatus>) =>
    splitWebsiteStatus(describeStatus(...args));

  it.each(["nl", "en"])(
    "has no note when nothing is special (%s)",
    (language) => {
      expect(split({}, { language })).toEqual({ isOnWebsite: true, note: "" });
      expect(
        splitWebsiteStatus(
          describeWebsiteStatus(undefined, true, language, today),
        ),
      ).toEqual({ isOnWebsite: false, note: "" });
    },
  );

  it.each([
    ["nl", "start op 1 maart 2027", "gestopt na 14 januari 2027"],
    ["en", "starts on 1 March 2027", "stopped after 14 January 2027"],
  ])("tells why it isn't on the website (%s)", (language, starts, stopped) => {
    expect(split({ startDate: day("2027-03-01") }, { language })).toEqual({
      isOnWebsite: false,
      note: starts,
    });
    expect(split({ endDate: day("2027-01-14") }, { language })).toEqual({
      isOnWebsite: false,
      note: stopped,
    });
  });

  it.each([
    ["nl", "tot en met 20 januari 2027", "met ongepubliceerde wijzigingen"],
    ["en", "until 20 January 2027", "with unpublished changes"],
  ])(
    "mentions the end and unpublished changes (%s)",
    (language, end, draft) => {
      const endDate = day("2027-01-20");
      expect(split({ endDate }, { language }).note).toBe(end);
      expect(split({}, { language, hasDraft: true })).toEqual({
        isOnWebsite: true,
        note: draft,
      });
      expect(split({ endDate }, { language, hasDraft: true }).note).toBe(
        `${end} (${draft})`,
      );
    },
  );
});
