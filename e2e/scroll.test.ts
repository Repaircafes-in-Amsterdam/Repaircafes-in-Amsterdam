import { test, expect, type Locator, type Page } from "@playwright/test";
import { t } from "./i18n";
import { upcomingItems } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

/** The element that scrolls the agenda (the nearest scrollable ancestor of the list). */
async function scrollContainer(page: Page): Promise<Locator> {
  await upcomingItems(page)
    .first()
    .evaluate((element) => {
      let node = element.parentElement;
      while (node) {
        const { overflowY } = getComputedStyle(node);
        if (
          /(auto|scroll)/.test(overflowY) &&
          node.scrollHeight > node.clientHeight
        ) {
          node.dataset.testScroller = "";
          return;
        }
        node = node.parentElement;
      }
      throw new Error("No scrollable ancestor found for the agenda");
    });
  return page.locator("[data-test-scroller]");
}

async function scrollTop(scroller: Locator) {
  return scroller.evaluate((element) => element.scrollTop);
}

/** Scrolls the agenda down a few screens and opens a cafe that's then on screen. */
async function scrollAndOpenCafe(page: Page) {
  await page.goto("/");
  const scroller = await scrollContainer(page);
  await scroller.evaluate((element) => element.scrollTo(0, 2000));
  await expect.poll(() => scrollTop(scroller)).toBeGreaterThan(1000);
  const position = await scrollTop(scroller);

  // Click the item that's in the middle of the screen.
  const link = page.locator(
    `ul li a[href*="/cafe/"] >> nth=${await middleItemIndex(page)}`,
  );
  const name = await link.locator("em").innerText();
  // Mark it, so we can check it's this exact item that's on screen again (a cafe can be listed several times).
  await link.evaluate((element) => (element.dataset.testOpened = ""));
  const href = (await link.getAttribute("href"))!;
  await link.click();
  await expect(page).toHaveURL(href);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  return { scroller, position, name };
}

async function middleItemIndex(page: Page) {
  return page.locator('ul li a[href*="/cafe/"]').evaluateAll((links) =>
    links.findIndex((link) => {
      const { top } = link.getBoundingClientRect();
      return top > window.innerHeight / 2;
    }),
  );
}

async function expectBackOnAgenda(page: Page, scroller: Locator) {
  await expect(page).toHaveURL("/");
  await expect(scroller).toBeVisible();
}

async function expectScrollRestored(
  page: Page,
  scroller: Locator,
  position: number,
  name: string,
) {
  await expect.poll(() => scrollTop(scroller)).toBe(position);
  // The cafe we opened is still on screen.
  const opened = page.locator("[data-test-opened]");
  await expect(opened).toContainText(name);
  await expect(opened).toBeInViewport();
}

test("agenda keeps its scroll position after browser back", async ({
  page,
}) => {
  const { scroller, position, name } = await scrollAndOpenCafe(page);
  await page.goBack();
  await expectBackOnAgenda(page, scroller);
  await expectScrollRestored(page, scroller, position, name);
});

test("agenda keeps its scroll position after the back button", async ({
  page,
}) => {
  const { scroller, position, name } = await scrollAndOpenCafe(page);
  await page
    .getByRole("link", { name: t("go-back") })
    .first()
    .click();
  await expectBackOnAgenda(page, scroller);

  // Known bug: clicking (or pressing Enter on) the back link moves the agenda up a few hundred pixels.
  // history.back() and a click event without focusing the link keep the position.
  // See https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam/issues/68. Remove this line once fixed.
  // Called here, so only the scroll position may fail, not the navigation above.
  test.fail();
  await expectScrollRestored(page, scroller, position, name);
});
