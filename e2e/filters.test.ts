import { test, expect } from "@playwright/test";
import { t } from "./i18n";
import {
  mapData,
  markerSlugs,
  markers,
  upcomingCafeSlugs,
  upcomingItems,
  waitForMap,
} from "./helpers";

const district = "Noord";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await waitForMap(page);
});

test("district filter updates the list, the map and the url", async ({
  page,
}) => {
  await expect(markers(page)).toHaveCount(mapData.length);
  const totalItems = await upcomingItems(page).count();
  expect(totalItems).toBeGreaterThan(0);

  await page.getByRole("combobox", { name: t("district.label") }).click();
  await page.getByRole("option", { name: t(`districts.${district}`) }).click();

  await expect(page).toHaveURL(`/?district=${district}`);
  const expectedMarkers = mapData.filter((rc) => rc.district === district);
  await expect(markers(page)).toHaveCount(expectedMarkers.length);

  // Every remaining event is in the chosen district.
  const items = upcomingItems(page);
  await expect(items.first()).toBeVisible();
  for (const text of await items.allInnerTexts()) {
    expect(text).toContain(`${t("agenda.in")} ${district}`);
  }
  expect(await items.count()).toBeLessThan(totalItems);

  // Back to all districts.
  await page.getByRole("combobox", { name: t("district.label") }).click();
  await page.getByRole("option", { name: t("districts.any") }).click();
  await expect(page).toHaveURL("/");
  await expect(markers(page)).toHaveCount(mapData.length);
});

test("district filter is read from the url", async ({ page }) => {
  await page.goto(`/?district=${district}`);
  await waitForMap(page);
  await expect(
    page.getByRole("combobox", { name: t("district.label") }),
  ).toHaveText(district);
  await expect(markers(page)).toHaveCount(
    mapData.filter((rc) => rc.district === district).length,
  );
});

test("outside office hours filter updates the list and the map", async ({
  page,
}) => {
  const totalItems = await upcomingItems(page).count();
  const checkbox = page.getByRole("checkbox", {
    name: t("outside-office-hours-only"),
  });

  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(page).toHaveURL("/?outside-office-hours=true");
  await expect.poll(() => markers(page).count()).toBeLessThan(mapData.length);
  expect(await markers(page).count()).toBeGreaterThan(0);
  expect(await upcomingItems(page).count()).toBeLessThan(totalItems);

  // The list and the map agree: every cafe left in the list still has a marker.
  const shownMarkers = await markerSlugs(page);
  for (const slug of await upcomingCafeSlugs(page)) {
    expect(shownMarkers).toContain(slug);
  }

  await checkbox.click();
  await expect(checkbox).not.toBeChecked();
  await expect(markers(page)).toHaveCount(mapData.length);
});

test("filters combine", async ({ page }) => {
  // What the app shows with only the outside office hours filter, so the test doesn't repeat its logic.
  await page.goto("/?outside-office-hours=true");
  await waitForMap(page);
  await expect.poll(() => markers(page).count()).toBeLessThan(mapData.length);
  const outsideOfficeHours = await markerSlugs(page);
  const inDistrict = mapData
    .filter((rc) => rc.district === district)
    .map((rc) => rc.slug);
  const expected = outsideOfficeHours
    .filter((slug) => inDistrict.includes(slug))
    .sort();
  expect(expected.length).toBeGreaterThan(0);

  await page.goto(`/?district=${district}&outside-office-hours=true`);
  await waitForMap(page);
  await expect(
    page.getByRole("checkbox", { name: t("outside-office-hours-only") }),
  ).toBeChecked();
  await expect
    .poll(async () => (await markerSlugs(page)).sort())
    .toEqual(expected);
});
