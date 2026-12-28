import { describe, expect, it } from "vitest";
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
