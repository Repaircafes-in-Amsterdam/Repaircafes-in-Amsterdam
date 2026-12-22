import { test, expect, type Page } from "@playwright/test";
import { t } from "./i18n";
import { mapData, markers, upcomingItems, waitForMap } from "./helpers";

// Next.js keeps pages you navigated away from in the DOM, hidden (React's <Activity>).
// These tests check that they still work when you return to them.

function visibleMarkers(page: Page) {
  return markers(page).filter({ visible: true });
}

async function openFromMenu(page: Page, name: string, path: string) {
  await page
    .getByRole("banner")
    .getByRole("link", { name, exact: true })
    .click();
  await expect(page).toHaveURL(path);
}

test("the agenda and the map work after returning from another page", async ({
  page,
}) => {
  await page.goto("/");
  await waitForMap(page);

  await openFromMenu(page, t("nav.map"), "/map");
  await expect(visibleMarkers(page)).toHaveCount(mapData.length);

  await openFromMenu(page, t("nav.agenda"), "/");
  await expect(visibleMarkers(page)).toHaveCount(mapData.length);
  await expect(upcomingItems(page).first()).toBeVisible();

  await openFromMenu(page, t("nav.map"), "/map");
  await expect(visibleMarkers(page)).toHaveCount(mapData.length);
});

test("the html from the server contains the agenda", async ({ request }) => {
  // Otherwise the list only shows up after the JavaScript has loaded, which is much slower.
  const html = await (await request.get("/?district=Noord")).text();
  expect(html).toMatch(/<a[^>]+href="\/cafe\/[^"]+\?district=Noord"/);
});
