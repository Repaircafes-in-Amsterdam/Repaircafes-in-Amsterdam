import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import nl from "@/messages/nl.json";
import createTestCafe from "@/app/utils/createTestCafe";
import OpeningTimes from "./OpeningTimes";

test("should show one line per time range, with each time kept together", () => {
  const rc = createTestCafe({
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:30", endTime: "12:00" },
      { rrule: "FREQ=WEEKLY;BYDAY=SA", startTime: "14:00", endTime: "16:00" },
    ],
  });
  const element = document.createElement("div");
  element.innerHTML = renderToStaticMarkup(
    <NextIntlClientProvider
      locale="nl"
      messages={nl}
      timeZone="Europe/Amsterdam"
    >
      <OpeningTimes rc={rc} />
    </NextIntlClientProvider>,
  );

  expect([...element.children].map((line) => line.textContent)).toEqual([
    "Elke dinsdag 10:30 - 12:00",
    "Elke zaterdag 14:00 - 16:00",
  ]);
  expect(
    [...element.querySelectorAll(".whitespace-nowrap")].map(
      (time) => time.textContent,
    ),
  ).toEqual(["10:30 - 12:00", "14:00 - 16:00"]);
});
