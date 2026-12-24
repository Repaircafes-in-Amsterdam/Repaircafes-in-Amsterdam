/**
 * Visual tests: screenshots of pages and states, compared against reference screenshots.
 *
 * The reference screenshots aren't committed. Make them right before a change (for example
 * on main, before a dependency update) with `npm run test:visual:baseline`, then check the
 * change with `npm run test:visual`. See README.
 */
import path from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { t } from "./i18n";
import { E2E_NOW } from "./constants";
import {
  findClickableMarker,
  marker,
  markerLabels,
  waitForMap,
} from "./helpers";

const cafe = "bibliotheek-fictie";
const festival = "leer-repareren";

test.beforeEach(async ({ page }) => {
  // The server side date is fixed with E2E_NOW (see playwright.config.ts), this fixes it in the browser.
  await page.clock.setFixedTime(new Date(E2E_NOW));
  // Map tiles aren't needed (see snap()).
  await page.route(/openfreemap\.org/, (route) => route.abort());
});

async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  // Keep the mouse from hovering anything.
  await page.mouse.move(0, 0);
}

/** Pages that scroll inside <main> get a viewport tall enough to show all of their content. */
async function fitToContent(page: Page) {
  const extra = await page
    .locator("main")
    .evaluate((main) => main.scrollHeight - main.clientHeight);
  const viewport = page.viewportSize()!;
  if (extra > 0) {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height + extra,
    });
  }
}

/** Compares the page with its reference screenshot. */
async function snap(page: Page, name: string) {
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: "disabled",
    caret: "hide",
    // Retina resolution, to see small differences.
    scale: "device",
    // Hides the map tiles, see the file.
    stylePath: path.join(import.meta.dirname, "screenshot.css"),
  });
}

async function screenshot(page: Page, name: string) {
  await settle(page);
  await snap(page, name);
}

const mapPages = [
  { name: "home", path: "/" },
  { name: "home-en", path: "/en" },
  { name: "home-filtered", path: "/?district=Noord&outside-office-hours=true" },
  { name: "cafe", path: `/cafe/${cafe}` },
  { name: "festival", path: `/festival/${festival}` },
  { name: "map", path: "/map" },
  { name: "map-panel", path: `/map?active=${cafe}` },
];

const contentPages = [
  { name: "events", path: "/events" },
  { name: "events-cafe", path: `/events/${cafe}` },
  { name: "repaircafes", path: "/repaircafes" },
  { name: "about", path: "/about" },
  { name: "cheatsheet", path: "/cheatsheet" },
  { name: "join-as-boardmember", path: "/join-as-boardmember" },
  { name: "stats", path: "/stats" },
  { name: "not-found", path: "/does-not-exist" },
];

const viewports = [
  { name: "desktop", viewport: { width: 1440, height: 900 } },
  { name: "mobile", viewport: { width: 390, height: 844 } },
];

for (const { name: size, viewport } of viewports) {
  test.describe(size, () => {
    test.use({ viewport });

    for (const { name, path } of mapPages) {
      test(name, async ({ page }) => {
        await page.goto(path);
        if (size === "desktop") await waitForMap(page);
        await screenshot(page, `${size}-${name}`);
      });
    }

    for (const { name, path } of contentPages) {
      test(name, async ({ page }) => {
        await page.goto(path);
        await settle(page);
        await fitToContent(page);
        await screenshot(page, `${size}-${name}`);
      });
    }
  });
}

test.describe("desktop states", () => {
  test("district select open", async ({ page }) => {
    await page.goto("/");
    await waitForMap(page);
    await page.getByRole("combobox", { name: t("district.label") }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await snap(page, "desktop-district-select");
  });

  test("language select open", async ({ page }) => {
    await page.goto("/about");
    await page.getByRole("combobox", { name: t("language") }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await snap(page, "desktop-language-select");
  });

  test("marker hovered", async ({ page }) => {
    await page.goto("/");
    await waitForMap(page);
    await settle(page);
    await marker(page, await findClickableMarker(page)).hover();
    await expect(markerLabels(page)).toHaveCount(1);
    await snap(page, "desktop-marker-hovered");
  });

  test("zoomed in with names", async ({ page }) => {
    await page.goto("/map");
    await waitForMap(page);
    const zoomIn = page.getByRole("button", { name: t("map.zoom-in") });
    // Zooming in twice (from the overview) shows all names.
    for (let i = 0; i < 2; i++) {
      await zoomIn.click();
      await page.waitForTimeout(500);
    }
    await expect(markerLabels(page).first()).toBeVisible();
    await screenshot(page, "desktop-map-zoomed-in");
  });
});

test.describe("mobile states", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu open", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await page.getByRole("button", { name: t("menu") }).click();
    await expect(page.getByRole("navigation")).toBeVisible();
    await snap(page, "mobile-menu");
  });
});
