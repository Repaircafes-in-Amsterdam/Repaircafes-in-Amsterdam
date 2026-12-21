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

const formFactor = args.desktop ? "desktop" : "mobile";
const runs = Math.max(1, parseInt(args.runs, 10));
const local = !args.url;
const baseURL = (args.url ?? `http://localhost:${PORT}`).replace(/\/$/, "");

const cafes = JSON.parse(fs.readFileSync("data/data/cafes.json", "utf8"));
const pages = args.pages
  ? args.pages.split(",")
  : ["/", "/map", "/events", "/repaircafes", `/cafe/${cafes[0].slug}`];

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

async function waitForServer(url, timeout = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Server at ${url} didn't start within ${timeout / 1000}s`);
}

async function startServer() {
  // Build into a separate folder, so a running `npm run dev` (which uses .next) isn't disturbed.
  const env = { ...process.env, E2E_NOW, NEXT_DIST_DIR: DIST_DIR };
  if (!args["skip-build"]) {
    console.log("Building the site…");
    const build = run("npm", ["run", "build"], { env });
    const code = await new Promise((resolve) => build.on("exit", resolve));
    if (code !== 0) throw new Error("Build failed");
  }
  const server = run("npx", ["next", "start", "--port", String(PORT)], {
    env,
    stdio: "ignore",
    detached: true,
  });
  await waitForServer(baseURL);
  return () => process.kill(-server.pid);
}

async function measure() {
  // Use the Chromium of Playwright (installed for the browser tests), unless CHROME_PATH is set.
  const chrome = await chromeLauncher.launch({
    chromePath: process.env.CHROME_PATH || chromium.executablePath(),
    chromeFlags: ["--headless=new", "--no-sandbox"],
  });
  const config = args.desktop ? desktopConfig : undefined;
  const flags = {
    port: chrome.port,
    output: "html",
    onlyCategories: ["performance"],
    logLevel: "error",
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
    await chrome.kill();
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
const target = local ? "local" : new URL(baseURL).hostname;
const baselineFile = path.join(
  OUTPUT_DIR,
  `baseline-${target}-${formFactor}.json`,
);

const stopServer = local ? await startServer() : () => {};
let results;
try {
  results = await measure();
} finally {
  stopServer();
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
    `No baseline yet, save one with --baseline (npm run perf:baseline).`,
  );
}
