import { test, expect, type Page } from "@playwright/test";
import { t } from "./i18n";
import {
  BLUE,
  ORANGE,
  findClickableMarker,
  mapData,
  marker,
  markerColor,
  markers,
  markerLabels,
  upcomingCafeSlugs,
  upcomingItem,
  waitForMap,
} from "./helpers";

function nameOf(slug: string) {
  return mapData.find((rc) => rc.slug === slug)!.name;
}

/** Moves the mouse somewhere neutral, so nothing is hovered. */
async function hoverNothing(page: Page) {
  await page.getByRole("banner").hover({ position: { x: 5, y: 5 } });
}

async function expectHighlighted(page: Page, slug: string) {
  await expect(upcomingItem(page, slug)).toHaveCSS("background-color", ORANGE);
  await expect.poll(() => markerColor(marker(page, slug))).toBe(ORANGE);
}

async function expectNotHighlighted(page: Page, slug: string) {
  await expect(upcomingItem(page, slug)).toHaveCSS("background-color", BLUE);
  await expect.poll(() => markerColor(marker(page, slug))).toBe(BLUE);
}

test.describe("home page map and agenda", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForMap(page);
  });

  test("clicking an upcoming item opens the cafe and highlights it", async ({
    page,
  }) => {
    const [slug] = await upcomingCafeSlugs(page);
    await upcomingItem(page, slug).click();

    await expect(page).toHaveURL(`/cafe/${slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: nameOf(slug) }),
    ).toBeVisible();
    await hoverNothing(page);
    await expectHighlighted(page, slug);
  });

  test("clicking a marker opens the cafe and highlights it", async ({
    page,
  }) => {
    // Pick a cafe that also has an upcoming event, so we can check the list too.
    const slug = await findClickableMarker(page, await upcomingCafeSlugs(page));
    await marker(page, slug).click();

    await expect(page).toHaveURL(`/cafe/${slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: nameOf(slug) }),
    ).toBeVisible();
    await hoverNothing(page);
    await expectHighlighted(page, slug);

    // Clicking the map background goes back to the agenda.
    const map = page.locator(".maplibregl-canvas");
    await map.click({ position: { x: 30, y: 30 } });
    await expect(page).toHaveURL("/");
    await expectNotHighlighted(page, slug);
  });

  test("hovering a marker highlights its upcoming item and shows its name", async ({
    page,
  }) => {
    const slug = await findClickableMarker(page, await upcomingCafeSlugs(page));
    await expectNotHighlighted(page, slug);
    await expect(markerLabels(page)).toHaveCount(0);

    await marker(page, slug).hover();
    await expectHighlighted(page, slug);
    await expect(markerLabels(page)).toHaveCount(1);
    await expect(markerLabels(page)).toHaveText(nameOf(slug));

    await hoverNothing(page);
    await expectNotHighlighted(page, slug);
    await expect(markerLabels(page)).toHaveCount(0);
  });

  test("hovering an upcoming item highlights its marker and shows its name", async ({
    page,
  }) => {
    const [slug] = await upcomingCafeSlugs(page);
    await expectNotHighlighted(page, slug);

    await upcomingItem(page, slug).hover();
    await expectHighlighted(page, slug);
    await expect(markerLabels(page)).toHaveCount(1);
    await expect(markerLabels(page)).toHaveText(nameOf(slug));

    await hoverNothing(page);
    await expectNotHighlighted(page, slug);
    await expect(markerLabels(page)).toHaveCount(0);
  });

  test("all marker names appear when zoomed in", async ({ page }) => {
    await hoverNothing(page);
    await expect(markerLabels(page)).toHaveCount(0);

    // Names appear above zoom level 13; each click zooms in one level.
    const zoomIn = page.getByRole("button", { name: t("map.zoom-in") });
    for (let i = 0; i < 6 && (await markerLabels(page).count()) === 0; i++) {
      await zoomIn.click();
      await page.waitForTimeout(500);
    }
    await expect(markerLabels(page)).toHaveCount(mapData.length);

    const zoomOut = page.getByRole("button", { name: t("map.zoom-out") });
    for (let i = 0; i < 6 && (await markerLabels(page).count()) > 0; i++) {
      await zoomOut.click();
      await page.waitForTimeout(500);
    }
    await expect(markerLabels(page)).toHaveCount(0);
  });
});

test.describe("map page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/map");
    await waitForMap(page);
    await expect(markers(page)).toHaveCount(mapData.length);
  });

  test("clicking a marker opens the panel", async ({ page }) => {
    const slug = await findClickableMarker(page);
    await marker(page, slug).click();

    await expect(page).toHaveURL(`/map?active=${slug}`);
    await expect(
      page.getByRole("heading", { name: nameOf(slug) }),
    ).toBeVisible();
    await hoverNothing(page);
    await expect.poll(() => markerColor(marker(page, slug))).toBe(ORANGE);

    await page.getByRole("button", { name: t("map.close") }).click();
    await expect(page).toHaveURL("/map");
    await expect(
      page.getByRole("heading", { name: nameOf(slug) }),
    ).toBeHidden();
    await expect.poll(() => markerColor(marker(page, slug))).toBe(BLUE);
  });

  test("the panel doesn't overlap the map credits", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    const credits = page.locator(".maplibregl-ctrl-attrib");
    await expect(credits).toContainText("OpenStreetMap");
    const bottomOf = async (locator: typeof credits) => {
      const { y, height } = (await locator.boundingBox())!;
      return y + height;
    };
    const closedBottom = await bottomOf(credits);

    const slug = await findClickableMarker(page);
    await marker(page, slug).click();
    const panel = page.getByTestId("map-panel");
    await expect(panel).toBeVisible();
    await expect
      .poll(async () =>
        Math.abs((await bottomOf(credits)) - (await panel.boundingBox())!.y),
      )
      .toBeLessThan(1);

    await page.getByRole("button", { name: t("map.close") }).click();
    await expect.poll(() => bottomOf(credits)).toBe(closedBottom);
  });

  test("the panel links to the cafe page", async ({ page }) => {
    const slug = await findClickableMarker(page);
    await marker(page, slug).click();
    await page.getByRole("link", { name: t("map.more-info") }).click();
    await expect(page).toHaveURL(`/cafe/${slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: nameOf(slug) }),
    ).toBeVisible();
  });

  test("hovering a marker shows its name", async ({ page }) => {
    const slug = await findClickableMarker(page);
    await marker(page, slug).hover();
    await expect(markerLabels(page)).toHaveText(nameOf(slug));
  });
});
