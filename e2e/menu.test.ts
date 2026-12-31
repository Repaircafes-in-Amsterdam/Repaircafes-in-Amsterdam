import { test, expect } from "@playwright/test";
import { t } from "./i18n";
import { getSampleMenuLinks } from "@/cms/sample-data/menu";

// Without a database the website shows the sample data
const about = getSampleMenuLinks("nl").at(-1)!.text;

test.describe("small screens", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("hamburger menu opens, navigates and closes", async ({ page }) => {
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: t("menu") });
    const nav = page.getByRole("navigation");

    // Desktop-only links are hidden; the menu is closed.
    await expect(menuButton).toBeVisible();
    await expect(nav).toBeHidden();
    await expect(
      page.getByRole("banner").getByRole("link", { name: about }),
    ).toBeHidden();

    await menuButton.click();
    await expect(nav).toBeVisible();
    await nav.getByRole("link", { name: about }).click();
    await expect(page).toHaveURL("/about");
    await expect(nav).toBeHidden();
  });

  test("hamburger menu closes when tapping outside of it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: t("menu") }).click();
    const nav = page.getByRole("navigation");
    await expect(nav).toBeVisible();
    // The invisible overlay covers the top bar.
    await page.mouse.click(10, 10);
    await expect(nav).toBeHidden();
  });

  test("language can be switched from the menu", async ({ page }) => {
    await page.goto("/about");
    await page.getByRole("button", { name: t("menu") }).click();
    await page.getByRole("navigation").getByText("EN", { exact: true }).click();
    await expect(page).toHaveURL("/en/about");
  });
});

test("hamburger menu is not shown on large screens", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: t("menu") })).toBeHidden();
  await expect(
    page.getByRole("banner").getByRole("link", { name: about }),
  ).toBeVisible();
});

test("the current page is marked, also for screen readers", async ({
  page,
}) => {
  await page.goto("/about");
  const current = page.getByRole("banner").locator('[aria-current="page"]');
  await expect(current).toHaveText(about);
  await page.goto("/en/map");
  await expect(current).toHaveText("Map");
});
