import { defineConfig, devices } from "@playwright/test";
import { E2E_NOW } from "./e2e/constants";

// By default the tests run against a production build (closest to what's deployed).
// Set E2E_DEV=1 to run against `next dev` instead, which is quicker while writing tests.
const useDevServer = !!process.env.E2E_DEV;

// Separate ports, so a run against the production build never ends up using a running dev server (or vice versa).
const PORT = useDevServer ? 3100 : 3101;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    [process.env.CI ? "github" : "list"],
    // Used by `npm run test:visual:report` to show screenshot differences.
    ["html", { open: "never" }],
  ],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    // Dutch is the default locale; with an English browser next-intl would redirect to /en.
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Screenshots are reference images for comparing before and after a change, not committed (see README).
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}{ext}",
  projects: [
    {
      name: "chromium",
      testIgnore: /visual\.test\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        // Wide enough for the list panel, the map and the detail panel side by side (xl).
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2,
      },
    },
    {
      name: "visual",
      testMatch: /visual\.test\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2,
      },
    },
  ],
  webServer: {
    command: useDevServer
      ? `npm run dev -- --port ${PORT}`
      : `npm run build && npx next start --port ${PORT}`,
    url: baseURL,
    // A dev server can be left running between runs (for example with test:e2e:ui), a production build is always fresh.
    reuseExistingServer: useDevServer && !process.env.CI,
    timeout: 5 * 60_000,
    env: {
      E2E_NOW,
      // Build into a separate folder, so a running `npm run dev` (which uses .next) isn't disturbed.
      NEXT_DIST_DIR: ".next-e2e",
      // No analytics for test runs. Next.js doesn't let .env.local override a variable
      // that's already set, so the empty key turns PostHog off.
      NEXT_PUBLIC_POSTHOG_KEY: "",
      // Never the real data, also when .env.local has a database. This shows cms/sample-data.
      DATABASE_URL: "",
    },
  },
});
