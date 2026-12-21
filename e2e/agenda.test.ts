import { test, expect, type Page } from "@playwright/test";
import { t } from "./i18n";
import { festivals } from "./data";
import { upcomingItems } from "./helpers";

// The agenda is shown next to a cafe or festival page only on large screens (xl, 1280px and wider).
// On smaller screens the sub-route page takes its place. This is decided in CSS (see ListPanel).
const sizes = [
  {
    name: "mobile",
    viewport: { width: 390, height: 844 },
    agendaNextToPage: false,
  },
  // Wide enough for the map, but not for both panels.
  {
    name: "tablet",
    viewport: { width: 1024, height: 768 },
    agendaNextToPage: false,
  },
  {
    name: "desktop",
    viewport: { width: 1440, height: 900 },
    agendaNextToPage: true,
  },
];

function agenda(page: Page) {
  return page.getByRole("heading", {
    level: 1,
    name: t("agenda.title"),
    exact: true,
  });
}

async function expectAgenda(page: Page, visible: boolean) {
  if (visible) await expect(agenda(page)).toBeVisible();
  else await expect(agenda(page)).toBeHidden();
}

for (const { name, viewport, agendaNextToPage } of sizes) {
  test.describe(`agenda (${name})`, () => {
    test.use({ viewport });

    test("is shown on the home page", async ({ page }) => {
      await page.goto("/");
      await expectAgenda(page, true);
      await expect(upcomingItems(page).first()).toBeVisible();
    });

    test(`is ${agendaNextToPage ? "shown next to" : "hidden on"} a cafe page`, async ({
      page,
    }) => {
      await page.goto("/");
      await expectAgenda(page, true);
      const link = page.locator('ul li a[href*="/cafe/"]').first();
      const cafeName = await link.locator("em").innerText();
      await link.click();
      await expect(
        page.getByRole("heading", { level: 1, name: cafeName }),
      ).toBeVisible();
      await expectAgenda(page, agendaNextToPage);
    });

    test(`is ${agendaNextToPage ? "shown next to" : "hidden on"} a festival page`, async ({
      page,
    }) => {
      const festival = festivals[0];
      await page.goto(`/festival/${festival.slug}`);
      await expect(
        page.getByRole("heading", { level: 1, name: festival.name }),
      ).toBeVisible();
      await expectAgenda(page, agendaNextToPage);
    });
  });
}
