import { expect, test } from "vitest";
import createTestCafe from "@/app/utils/createTestCafe";
import createTestTranslator from "@/app/utils/createTestTranslator";
import getOpeningTimesText from "@/app/utils/getOpeningTimesText";
import getCafeJsonLd from "./getCafeJsonLd";

const rc = createTestCafe({
  district: "Noord",
  openingTimes: [
    { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
  ],
});

test.each([
  ["nl", "Repair Café in Amsterdam Noord, open elke dinsdag 10:00 - 12:00"],
  ["en", "Repair Café in Amsterdam Noord, open every Tuesday 10:00 - 12:00"],
] as const)("should have a description in %s", (locale, description) => {
  const openingTimes = getOpeningTimesText(
    rc,
    createTestTranslator(locale),
    locale,
  );
  const jsonLd = getCafeJsonLd(
    rc,
    openingTimes,
    createTestTranslator(locale, "cafe"),
  );
  expect(jsonLd).toMatchObject({ description });
});
