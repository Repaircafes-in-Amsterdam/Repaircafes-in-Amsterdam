import { test, expect } from "@playwright/test";
import { t } from "./i18n";
import { cafes, festivals } from "./data";
import { sampleDonationLinks } from "../cms/sample-data/donations";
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

    test("unknown festival gives 404", async ({ page }) => {
      const response = await page.goto(`${prefix}/festival/does-not-exist`);
      expect(response?.status()).toBe(404);
    });
  });
}

test("donation url forwards to the payment link for now", async ({
  page,
  request,
}) => {
  const [slug, link] = Object.entries(sampleDonationLinks)[0];
  const response = await request.get(`/d/${slug}`, {
    headers: { "Accept-Language": "nl" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe(link);
  expect(response.headers()["cache-control"]).toContain("no-store");

  await page.goto(`/cafe/${slug}`);
  await expect(page.locator(`a[href="/d/${slug}"]`)).toBeVisible();
});

test("donation url without a payment link gives 404", async ({ page }) => {
  for (const slug of [cafeSlug, "does-not-exist"]) {
    expect(sampleDonationLinks).not.toHaveProperty(slug);
    const response = await page.goto(`/d/${slug}`);
    expect(response?.status()).toBe(404);
  }
});

test("old cafe events url redirects", async ({ page }) => {
  await page.goto(`/cafe/${cafeSlug}/events`);
  await expect(page).toHaveURL(`/events/${cafeSlug}`);
});

test("events pages are kept out of search engines", async ({ page }) => {
  for (const path of [
    "/events",
    `/events/${cafeSlug}`,
    "/en/events",
    `/en/events/${cafeSlug}`,
  ]) {
    const response = await page.goto(path);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  }
});

test("api returns cafes as csv", async ({ request }) => {
  const csv = await request.get("/api/cafes.csv");
  expect(csv.ok()).toBe(true);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const text = await csv.text();
  for (const { name } of cafes) expect(text).toContain(name);
});

test("sitemap has the cafes, festivals and pages", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of [
    `/cafe/${cafeSlug}`,
    `/festival/${festivalSlug}`,
    "/about",
    "/cheatsheet",
    "/map",
    "/stats",
  ]) {
    expect(sitemap).toContain(`<loc>https://repaircafe.amsterdam${path}</loc>`);
    expect(sitemap).toContain(`https://repaircafe.amsterdam/en${path}`);
  }
});

test("links between pages follow the language", async ({ page }) => {
  await page.goto("/en/about");
  const link = page.locator('main a[href$="/join-as-boardmember"]');
  await expect(link).toHaveAttribute("href", "/en/join-as-boardmember");
  await link.click();
  await expect(page).toHaveURL("/en/join-as-boardmember");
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
