// Makes the screenshots of the CMS in docs/cms-screenshots, which the README shows. In Dutch and the light
// theme, with the made-up data of the demo. It uses its own database, that's removed afterwards, so it
// doesn't change the one of `npm run demo`.
//
//   npm run cms-screenshots
//   npm run cms-screenshots -- --only dashboard    only the files with this in their name
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { accounts, PASSWORD } from "./demo/accounts.mjs";
import { dropDatabase, findPort, prepareDatabase } from "./demo/server.mjs";
import { getDatabaseName } from "./demo/utils.mjs";

const OUTPUT = "docs/cms-screenshots";
const SUFFIX = "_shots";
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
// The first time Next.js still has to compile a page
const LOAD_TIMEOUT = 90_000;
// For everything else, so a button that's gone is noticed soon
const TIMEOUT = 15_000;
const AT_ONCE = 4;

const openTab = (name) => (page) =>
  page.getByRole("button", { name, exact: true }).click();

const cafe = { collection: "cafes", slug: "bibliotheek-fictie" };

// Every one is made in a new browser window, so they don't influence each other
const screenshots = [
  { file: "02-inloggen", account: null, path: "/login" },
  { file: "03-dashboard", account: "organiser" },
  { file: "03-dashboard-leeg", account: "new" },
  { file: "03-dashboard-commentaar", account: "feedback" },
  {
    file: "03b-menu",
    account: "organiser",
    prepare: (page) =>
      page.locator("button.nav-toggler:visible").first().click(),
  },
  {
    file: "04-repair-cafes-overzicht",
    account: "organiser",
    path: "/collections/cafes",
  },
  {
    file: "05-repair-cafe-gegevens",
    account: "organiser",
    document: cafe,
  },
  {
    file: "06-repair-cafe-locatie",
    account: "organiser",
    document: cafe,
    prepare: openTab("Locatie"),
  },
  {
    file: "07-repair-cafe-openingstijden",
    account: "organiser",
    document: cafe,
    prepare: openTab("Openingstijden"),
  },
  {
    file: "08-repair-cafe-openingstijden-open",
    account: "organiser",
    document: cafe,
    // Nothing is saved
    async prepare(page) {
      await openTab("Openingstijden")(page);
      await page.getByRole("button", { name: "Alles tonen" }).first().click();
      // There's a button over the text
      await page.getByText(/^Gesloten: /).click({ force: true });
      await page.getByRole("button", { name: "Voeg Periode toe" }).click();
      await page.getByRole("button", { name: "Voeg Extra datum toe" }).click();
      await page.getByText(/^Start en stop: /).click({ force: true });
    },
  },
  {
    file: "09-repair-cafe-donaties",
    account: "organiser",
    // Has an approved payment link, see cms/sample-data/donations.ts
    document: cafe,
    async prepare(page) {
      await openTab("Donaties")(page);
      await page.getByRole("img", { name: /^QR-code van / }).waitFor();
    },
  },
  {
    file: "12-festivals-overzicht",
    account: "organiser",
    path: "/collections/festivals",
  },
  {
    file: "13-festival-bewerken",
    account: "organiser",
    document: { collection: "festivals", slug: "reparatiemarkt-diemen" },
  },
  { file: "14-account", account: "organiser", path: "/account" },
  {
    file: "15-mobiel-overzicht",
    account: "organiser",
    path: "/collections/cafes",
    mobile: true,
  },
  {
    file: "16-mobiel-repair-cafe",
    account: "organiser",
    document: cafe,
    mobile: true,
  },
  { file: "20-communitymanager-dashboard", account: "manager" },
];

/** Where to edit something, the ids aren't always the same. */
async function getPath(request, { collection, slug }) {
  const response = await request.get(`/api/${collection}`, {
    params: { "where[slug][equals]": slug, draft: "true", depth: "0" },
    timeout: LOAD_TIMEOUT,
  });
  const { docs } = await response.json();
  if (!docs?.length) throw new Error(`There's no ${slug} in the ${collection}`);
  return `/collections/${collection}/${docs[0].id}`;
}

/** The cookies of every account. One by one, since logins at the same time replace each other. */
async function logIn(browser, baseURL, ids) {
  const sessions = {};
  for (const id of new Set(ids.filter(Boolean))) {
    const { email } = accounts.find((account) => account.id === id);
    const context = await browser.newContext({ baseURL });
    const response = await context.request.post("/api/users/login", {
      data: { email, password: PASSWORD },
      timeout: LOAD_TIMEOUT,
    });
    if (!response.ok()) throw new Error(`${email} can't log in`);
    sessions[id] = await context.storageState();
    await context.close();
  }
  return sessions;
}

async function makeScreenshot(browser, baseURL, sessions, screenshot) {
  const { file, account, document, mobile, prepare } = screenshot;
  const context = await browser.newContext({
    baseURL,
    storageState: sessions[account],
    viewport: mobile ? MOBILE : DESKTOP,
    deviceScaleFactor: 2,
    hasTouch: mobile,
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(TIMEOUT);
  context.setDefaultNavigationTimeout(LOAD_TIMEOUT);
  try {
    // The CMS remembers things like the last opened tab per account, which the next screenshot would show
    await context.route("**/api/payload-preferences/**", (route) =>
      route.request().method() === "GET"
        ? route.continue()
        : route.fulfill({ json: {} }),
    );
    const page = await context.newPage();
    const adminPath = document
      ? await getPath(context.request, document)
      : (screenshot.path ?? "");
    await page.goto(`/admin${adminPath}`);
    await page.waitForLoadState("networkidle");
    if (account && page.url().includes("/login"))
      throw new Error(`${account} isn't logged in`);
    await prepare?.(page);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    // The grey blocks of fields that are still loading
    await page.waitForFunction(
      () => !document.querySelector(".shimmer-effect"),
    );
    // Otherwise the bar at the top is halfway the screenshot
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(() => window.scrollY === 0);
    // For what still slides or fades in
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(OUTPUT, `${file}.png`),
      // On a phone only what fits on it
      fullPage: !mobile,
      animations: "disabled",
      scale: "device",
      // The button of Next.js while developing
      style: "nextjs-portal { display: none }",
    });
    console.log(`  ${file}.png`);
  } finally {
    await context.close();
  }
}

async function waitForServer(server, url) {
  const end = Date.now() + LOAD_TIMEOUT;
  while (Date.now() < end) {
    if (server.exitCode !== null) throw new Error("The website didn't start");
    try {
      return await fetch(url, { signal: AbortSignal.timeout(LOAD_TIMEOUT) });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error("The website took too long to start");
}

const { values } = parseArgs({ options: { only: { type: "string" } } });
const selected = screenshots.filter(
  ({ file }) => !values.only || file.includes(values.only),
);

let server, browser;
try {
  if (!selected.length)
    throw new Error(`There's no screenshot with "${values.only}" in its name`);

  const env = prepareDatabase(process.cwd(), { reset: true, suffix: SUFFIX });
  const port = await findPort();
  const baseURL = `http://localhost:${port}`;
  server = spawn(
    process.execPath,
    [
      ...["node_modules/next/dist/bin/next", "dev"],
      ...["--port", String(port), "--hostname", "localhost"],
    ],
    {
      // Its own folder, so a running demo isn't disturbed
      env: { ...env, NEXT_DIST_DIR: ".next-screenshots" },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
  await waitForServer(server, `${baseURL}/admin/login`);

  browser = await chromium.launch();
  fs.mkdirSync(OUTPUT, { recursive: true });
  console.log(`Saving in ${OUTPUT}:`);
  const sessions = await logIn(
    browser,
    baseURL,
    selected.map(({ account }) => account),
  );
  const queue = [...selected];
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      try {
        await makeScreenshot(browser, baseURL, sessions, next);
      } catch (error) {
        // The others can still succeed
        console.error(`  ${next.file}.png failed: ${error.message}`);
        process.exitCode = 1;
      }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    const stopped = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await stopped;
  }
  // Also when it stopped halfway
  dropDatabase(getDatabaseName(process.cwd(), SUFFIX));
}
