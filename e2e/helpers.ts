import { expect, type Locator, type Page } from "@playwright/test";
import { colors } from "../colors.mjs";
import { mapData } from "./data";

export { mapData };

/** Converts "#ED6A42" to "rgb(237, 106, 66)", the way getComputedStyle reports colors. */
export function hexToRgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`;
}

export const ORANGE = hexToRgb(colors.orange.DEFAULT);
export const BLUE = hexToRgb(colors.blue.DEFAULT);

/** Fails the test when the page logs errors or throws uncaught exceptions. */
export function collectPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    // Missing map tiles or fonts (network hiccups at the tile server) are not our bugs.
    if (message.location().url.includes("openfreemap.org")) return;
    // The browser logs the 404 response itself on purpose-made 404 pages.
    if (text.includes("404 (Not Found)")) return;
    errors.push(text);
  });
  return errors;
}

/** The list of upcoming events on the home page (the "Agenda" side panel). */
export function upcomingItems(page: Page) {
  return page.locator('ul li a[href*="/cafe/"], ul li a[href*="/festival/"]');
}

export function upcomingItem(page: Page, slug: string) {
  return page.locator(`ul li a[href*="/cafe/${slug}"]`).first();
}

export function markers(page: Page) {
  return page.locator(".maplibregl-marker");
}

export function marker(page: Page, slug: string) {
  return page.locator(`.maplibregl-marker[data-slug="${slug}"]`);
}

/** The names shown below markers (when hovered, or for all markers when zoomed in). */
export function markerLabels(page: Page) {
  return page.locator(".maplibregl-popup");
}

export async function waitForMap(page: Page) {
  await expect(markers(page).first()).toBeVisible();
}

/** The color the marker icon is drawn in (its svg uses currentColor). */
export async function markerColor(markerLocator: Locator) {
  return markerLocator
    .locator("svg")
    .evaluate((svg) => getComputedStyle(svg).color);
}

/**
 * Markers overlap each other, so a click on one can land on another.
 * Returns the first of the given slugs whose marker is on screen and not covered by another marker.
 */
export async function findClickableMarker(page: Page, slugs?: string[]) {
  const slug = await page.evaluate((slugs) => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(".maplibregl-marker[data-slug]"),
    );
    const map = document
      .querySelector(".maplibregl-map")!
      .getBoundingClientRect();
    for (const element of elements) {
      const slug = element.dataset.slug!;
      if (slugs && !slugs.includes(slug)) continue;
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      // Keep clear of the map edges and the zoom buttons in the top right.
      if (x < map.left + 20 || x > map.right - 80) continue;
      if (y < map.top + 100 || y > map.bottom - 40) continue;
      const hit = document.elementFromPoint(x, y);
      if (hit && element.contains(hit)) return slug;
    }
    return null;
  }, slugs ?? null);
  expect(slug, "a marker that can be clicked").not.toBeNull();
  return slug!;
}

/** Slugs of the cafes that appear in the upcoming list (festivals have no marker). */
export async function upcomingCafeSlugs(page: Page) {
  const hrefs = await page
    .locator('ul li a[href*="/cafe/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  return [
    ...new Set(hrefs.map((href) => href.split("/cafe/")[1].split("?")[0])),
  ];
}

export async function markerSlugs(page: Page) {
  return markers(page).evaluateAll((elements) =>
    elements.map((element) => (element as HTMLElement).dataset.slug!),
  );
}
