import { test, expect } from "@playwright/test";
import { t } from "./i18n";
import { cafes, festivals } from "./data";
import { collectPageErrors } from "./helpers";

const cafeSlug = cafes[0].slug;
const festivalSlug = festivals[0].slug;

const paths = [
  "/",
  "/map",
  "/events",
  "/repaircafes",
  "/about",
  "/cheatsheet",
  "/join-as-boardmember",
  "/stats",
  `/cafe/${cafeSlug}`,
  `/festival/${festivalSlug}`,
  `/events/${cafeSlug}`,
];

// Dutch is the default locale and has no prefix.
const locales = [
  { locale: "nl", prefix: "" },
  { locale: "en", prefix: "/en" },
];

for (const { locale, prefix } of locales) {
  test.describe(`pages (${locale})`, () => {
    for (const path of paths) {
      test(path, async ({ page }) => {
        const errors = collectPageErrors(page);
        const response = await page.goto(`${prefix}${path}`);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.locator("h1").first()).not.toBeEmpty();
        await page.waitForLoadState("networkidle");
        expect(errors).toEqual([]);
      });
    }

    test("unknown page gives 404", async ({ page }) => {
      const response = await page.goto(`${prefix}/does-not-exist`);
      expect(response?.status()).toBe(404);
    });

    test("unknown cafe gives 404", async ({ page }) => {
      const response = await page.goto(`${prefix}/cafe/does-not-exist`);
      expect(response?.status()).toBe(404);
    });
  });
}

test("old cafe events url redirects", async ({ page }) => {
  await page.goto(`/cafe/${cafeSlug}/events`);
  await expect(page).toHaveURL(`/events/${cafeSlug}`);
});

test("api returns cafes as json and csv", async ({ request }) => {
  const json = await request.get("/api/cafes.json");
  expect(json.ok()).toBe(true);
  const data = await json.json();
  expect(data.length).toBe(cafes.length);

  const csv = await request.get("/api/cafes.csv");
  expect(csv.ok()).toBe(true);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain(cafes[0].name);
});

test("switching language keeps the page", async ({ page }) => {
  await page.goto("/map");
  await page.getByRole("combobox", { name: t("language") }).click();
  await page.getByRole("option", { name: "EN" }).click();
  await expect(page).toHaveURL("/en/map");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("link", { name: t("nav.map", "en"), exact: true }),
  ).toBeVisible();
});
