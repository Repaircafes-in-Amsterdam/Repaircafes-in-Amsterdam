// Measures the performance of the main pages with Lighthouse (the same engine as PageSpeed Insights and
// the Lighthouse panel in Chrome's DevTools) and compares the numbers with a saved baseline.
//
// Usage:
//   node scripts/lighthouse.mjs                 Build the site, measure it and compare with the baseline
//   node scripts/lighthouse.mjs --baseline      Same, but save the results as the new baseline
//   node scripts/lighthouse.mjs --url https://repaircafe.amsterdam   Measure a deployed site (no build)
//
// Options:
//   --desktop         Desktop instead of mobile (PageSpeed Insights shows mobile first)
//   --runs <n>        Runs per page, the median is used (default 3, Lighthouse numbers vary from run to run)
//   --pages <a,b>     Only these paths, for example --pages /,/events
//   --skip-build      Reuse the last build in .next-lighthouse
//
// Results (HTML reports of the median runs and the numbers as JSON) are saved in lighthouse/, which isn't committed.

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import * as chromeLauncher from "chrome-launcher";
import lighthouse, { desktopConfig } from "lighthouse";
import { chromium } from "@playwright/test";
// The same date as the browser tests, so the agenda (and so the page content) is the same on every run.
import { E2E_NOW } from "../e2e/constants.ts";

const { values: args } = parseArgs({
  options: {
    baseline: { type: "boolean", default: false },
    url: { type: "string" },
    desktop: { type: "boolean", default: false },
    runs: { type: "string", default: "3" },
    pages: { type: "string" },
    "skip-build": { type: "boolean", default: false },
  },
});

const PORT = 3102;
const DIST_DIR = ".next-lighthouse";
const OUTPUT_DIR = "lighthouse";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const formFactor = args.desktop ? "desktop" : "mobile";
const runs = Number(args.runs);
if (!/^[1-9]\d*$/.test(args.runs) || !Number.isSafeInteger(runs))
  fail(`--runs must be a positive whole number, got "${args.runs}"`);
const local = !args.url;
let baseURL = `http://localhost:${PORT}`;
// Results are saved per target, so different sites (or ports) don't share a baseline.
let target = "local";
if (!local) {
  let url;
  try {
    url = new URL(args.url);
  } catch {
    fail(`--url isn't a valid URL: "${args.url}"`);
  }
  // The pages are appended to the URL, so a query or fragment would end up in the wrong place.
  if (url.search || url.hash)
    fail("--url can't have a query (?) or fragment (#)");
  baseURL = (url.origin + url.pathname).replace(/\/$/, "");
  target = `${url.protocol}${url.host}${url.pathname}`
    .replace(/[^a-z0-9.]+/gi, "-")
    .replace(/^-|-$/g, "");
}

async function getCafe() {
  // The local build has the made-up Repair Cafés of cms/sample-data
  if (local) return "bibliotheek-fictie";
  // The oldest one, so it's the same page every time
  const url = `${baseURL}/api/cafes?limit=1&depth=0&sort=id`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { docs } = await response.json();
    if (!docs?.length) throw new Error("it returned nothing");
    return docs[0].slug;
  } catch (error) {
    fail(
      `Couldn't get a Repair Café from ${url}: ${error.message}. Choose the pages yourself with --pages.`,
    );
  }
}

const pages = args.pages
  ? args.pages.split(",")
  : ["/", "/map", "/events", "/repaircafes", `/cafe/${await getCafe()}`];

// The numbers PageSpeed Insights shows at the top, lower is better except for the score.
const METRICS = [
  { id: "score", label: "Score", unit: "", higherIsBetter: true },
  { id: "first-contentful-paint", label: "FCP", unit: "ms" },
  { id: "largest-contentful-paint", label: "LCP", unit: "ms" },
  { id: "total-blocking-time", label: "TBT", unit: "ms" },
  { id: "cumulative-layout-shift", label: "CLS", unit: "" },
  { id: "speed-index", label: "SI", unit: "ms" },
  { id: "total-byte-weight", label: "Bytes", unit: "kB" },
];

function getMetrics(lhr) {
  const result = { score: Math.round(lhr.categories.performance.score * 100) };
  for (const { id } of METRICS.slice(1))
    result[id] = lhr.audits[id].numericValue;
  return result;
}

// For example a page that doesn't exist gives no numbers, which shouldn't end up in a baseline.
function checkResult(url, lhr) {
  const problem = lhr.runtimeError
    ? lhr.runtimeError.message
    : lhr.categories.performance.score === null
      ? "no performance score"
      : METRICS.slice(1).find(
          ({ id }) => !Number.isFinite(lhr.audits[id]?.numericValue),
        )?.id;
  if (problem)
    throw new Error(`\nLighthouse couldn't measure ${url}: ${problem}`);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function format(metric, value) {
  if (value === undefined) return "-";
  if (metric.unit === "ms") return `${Math.round(value)} ms`;
  if (metric.unit === "kB") return `${Math.round(value / 1024)} kB`;
  if (metric.id === "cumulative-layout-shift") return value.toFixed(3);
  return String(value);
}

function formatDiff(metric, value, baseValue) {
  if (baseValue === undefined) return "";
  const diff = value - baseValue;
  // Ignore differences that are within the usual noise of Lighthouse.
  const noise = { ms: 50, kB: 1024, "": metric.id === "score" ? 2 : 0.005 }[
    metric.unit
  ];
  if (Math.abs(diff) < noise) return "";
  const better = metric.higherIsBetter ? diff > 0 : diff < 0;
  const sign = diff > 0 ? "+" : "-";
  const text = format(metric, Math.abs(diff));
  return ` ${better ? "\x1b[32m" : "\x1b[31m"}${sign}${text}\x1b[0m`;
}

function run(command, commandArgs, options = {}) {
  return spawn(command, commandArgs, { stdio: "inherit", ...options });
}

// Stops the server and Chrome, also on Ctrl-C and on errors. Each one is stopped once.
const cleanups = new Set();
// Every call waits for the cleanup that's already running, so a second Ctrl-C doesn't exit
// before Chrome and the server are stopped.
let cleaning = Promise.resolve();
function cleanUp() {
  // catch(): a failed cleanup shouldn't block the next one.
  cleaning = cleaning
    .catch(() => {})
    .then(async () => {
      for (const cleanup of cleanups) {
        cleanups.delete(cleanup);
        await cleanup();
      }
    });
  return cleaning;
}
for (const [signal, code] of [
  ["SIGINT", 130],
  ["SIGTERM", 143],
]) {
  process.on(signal, async () => {
    await cleanUp();
    process.exit(code);
  });
}

async function isResponding(url) {
  try {
    await fetch(url);
    return true;
  } catch {
    return false;
  }
}

// Waits for the "Ready" message of Next.js, instead of for any response on the port, so a server
// that took the port in the meantime is never measured: Next.js then exits with an error.
function waitForServer(server, timeout = 60_000) {
  return new Promise((resolve, reject) => {
    let output = "";
    const timer = setTimeout(
      () =>
        reject(new Error(`The server didn't start within ${timeout / 1000}s`)),
      timeout,
    );
    const onData = (data) => {
      output += data;
      if (/\bReady\b/.test(output)) {
        clearTimeout(timer);
        resolve();
      }
    };
    server.stdout.on("data", onData);
    server.stderr.on("data", (data) => (output += data));
    server.on("exit", () => {
      clearTimeout(timer);
      reject(new Error(`The server stopped before it was ready:\n${output}`));
    });
  });
}

async function startServer() {
  // Build into a separate folder, so a running `npm run dev` (which uses .next) isn't disturbed.
  const env = {
    ...process.env,
    E2E_NOW,
    NEXT_DIST_DIR: DIST_DIR,
    // No analytics for measurements. Next.js doesn't let .env.local override a variable
    // that's already set, so the empty key turns PostHog off.
    NEXT_PUBLIC_POSTHOG_KEY: "",
    // Always measure the same made-up data (cms/sample-data), also when .env.local has a database.
    DATABASE_URL: "",
  };
  if (!args["skip-build"]) {
    console.log("Building the site…");
    const build = run("npm", ["run", "build"], { env });
    const code = await new Promise((resolve) => build.on("exit", resolve));
    if (code !== 0) throw new Error("Build failed");
  }
  // Otherwise another server (for example of an earlier run) would be measured.
  if (await isResponding(baseURL))
    throw new Error(
      `Port ${PORT} is already in use, stop what's running there first`,
    );
  // Only reachable from this computer.
  const server = run(
    "npx",
    ["next", "start", "--hostname", "localhost", "--port", String(PORT)],
    { env, stdio: ["ignore", "pipe", "pipe"], detached: true },
  );
  cleanups.add(() => {
    try {
      // Stop the whole process group: npx and the Next.js server it started.
      process.kill(-server.pid);
    } catch {
      // Already stopped.
    }
  });
  await waitForServer(server);
}

async function measure() {
  // Use the Chromium of Playwright (installed for the browser tests), unless CHROME_PATH is set.
  const launch = chromeLauncher.launch({
    chromePath: process.env.CHROME_PATH || chromium.executablePath(),
    chromeFlags: ["--headless=new"],
    // Ctrl-C is handled by cleanUp(), which also stops the server.
    handleSIGINT: false,
  });
  // Registered before Chrome is ready, so Ctrl-C during the launch also stops it.
  cleanups.add(() =>
    launch.then(
      (chrome) => chrome.kill(),
      () => {},
    ),
  );
  const chrome = await launch;
  const config = args.desktop ? desktopConfig : undefined;
  const flags = {
    port: chrome.port,
    output: "html",
    onlyCategories: ["performance"],
    logLevel: "error",
    // Measurements aren't visits, so they shouldn't end up in the analytics of a deployed site
    // (with --url). PostHog's own scripts are left out of the numbers as well.
    blockedUrlPatterns: ["*.posthog.com"],
  };
  const results = {};
  try {
    for (const page of pages) {
      const url = baseURL + page;
      const pageRuns = [];
      for (let i = 0; i < runs; i++) {
        process.stdout.write(
          `\rMeasuring ${url} (${i + 1}/${runs})…`.padEnd(80),
        );
        const result = await lighthouse(url, flags, config);
        checkResult(url, result.lhr);
        pageRuns.push({
          metrics: getMetrics(result.lhr),
          report: result.report,
        });
      }
      const metrics = {};
      for (const { id } of METRICS)
        metrics[id] = median(pageRuns.map((r) => r.metrics[id]));
      // Keep the report of the run closest to the median score, to look into the details.
      const medianRun = pageRuns.reduce((a, b) =>
        Math.abs(b.metrics.score - metrics.score) <
        Math.abs(a.metrics.score - metrics.score)
          ? b
          : a,
      );
      const name =
        page === "/" ? "home" : page.replace(/^\//, "").replace(/\//g, "-");
      fs.writeFileSync(
        path.join(OUTPUT_DIR, `${name}-${target}-${formFactor}.html`),
        medianRun.report,
      );
      results[page] = metrics;
    }
    process.stdout.write("\r".padEnd(80) + "\r");
  } finally {
    await cleanUp();
  }
  return results;
}

function printTable(results, baseline) {
  const pageWidth = Math.max(...pages.map((p) => p.length), 4);
  const columnWidth = 16;
  const header = [
    "Page".padEnd(pageWidth),
    ...METRICS.map((m) => m.label.padEnd(columnWidth)),
  ];
  console.log(header.join("  "));
  for (const page of pages) {
    const cells = METRICS.map((metric) => {
      const value = results[page][metric.id];
      const text =
        format(metric, value) +
        formatDiff(metric, value, baseline?.[page]?.[metric.id]);
      // Pad on the visible length, without the color codes.
      const visible = text.replace(/\x1b\[\d+m/g, "").length;
      return text + " ".repeat(Math.max(0, columnWidth - visible));
    });
    console.log([page.padEnd(pageWidth), ...cells].join("  "));
  }
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
const baselineFile = path.join(
  OUTPUT_DIR,
  `baseline-${target}-${formFactor}.json`,
);

let results;
try {
  if (local) await startServer();
  results = await measure();
} catch (error) {
  // Clean up first, process.exit() would skip a finally block.
  await cleanUp();
  fail(error.message);
} finally {
  await cleanUp();
}

const baseline =
  !args.baseline && fs.existsSync(baselineFile)
    ? JSON.parse(fs.readFileSync(baselineFile, "utf8"))
    : undefined;

console.log(
  `\nLighthouse performance, ${formFactor}, ${target}, median of ${runs} run(s):\n`,
);
printTable(results, baseline);
console.log(
  `\nReports of the median runs: ${OUTPUT_DIR}/*-${target}-${formFactor}.html`,
);

fs.writeFileSync(
  path.join(OUTPUT_DIR, `latest-${target}-${formFactor}.json`),
  JSON.stringify(results, null, 2),
);
if (args.baseline) {
  fs.writeFileSync(baselineFile, JSON.stringify(results, null, 2));
  console.log(`Saved as baseline: ${baselineFile}`);
} else if (baseline) {
  console.log(
    `Compared with ${baselineFile} (green is better, red is worse, small differences are hidden).`,
  );
} else {
  console.log(
    `No baseline yet, save one with --baseline${local ? " (npm run perf:baseline)" : ""}.`,
  );
}
