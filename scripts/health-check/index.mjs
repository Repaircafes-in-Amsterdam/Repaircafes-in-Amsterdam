// Check whether the Repair Café data still matches the outside world:
//   npm run health-check
// Or check a single link, like one from another source:
//   npm run health-check -- --link https://example.org
//
// It only reads. The report goes to health-check/report.md (gitignored), grouped by Repair Café and
// with all links, so everything can be checked by hand. health-check/findings.json remembers when
// something was first found, so a later run can tell what's new.
//
// A finding means "have a look" or "ask the Repair Café", not "our data is wrong": websites are
// often out of date as well. README.md in this folder describes the complete monthly check.
import fs from "fs";
import path from "path";
import { parseArgs } from "util";
import { convert } from "html-to-text";
import { createTranslator } from "next-intl";
import { runnerImport } from "vite";
import * as u from "./utils.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUTPUT = path.join(ROOT, "health-check");
const SITE = "https://repaircafe.amsterdam";
const ORG_MAP =
  "https://www.repaircafe.org/wp-json/v1/map?northeast=52.42972404904461,5.023339855477786&southwest=52.284119533864214,4.72238411160501";
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36";
const MONTHS_AHEAD = 3;
const OUR_AREA = /\b(Amsterdam|Diemen|Weesp)\b/;
const LEVELS = {
  problem: "🔴 Problem",
  different: "🟠 Different",
  data: "🟡 Our data",
  manual: "🔵 Check by hand",
  info: "⚪ Info",
};

const readData = (name) =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, "data/data", `${name}.json`), "utf8"),
  );
// Run the code of the website itself, to see what visitors see.
const importFromSite = async (file) =>
  (
    await runnerImport(path.join(ROOT, file), {
      root: ROOT,
      resolve: { alias: { "@": ROOT } },
      plugins: [
        {
          // Next.js handles this import itself, outside of Next.js it needs a stand-in
          name: "server-only",
          enforce: "pre",
          resolveId: (id) => (id === "server-only" ? "\0server-only" : null),
          load: (id) => (id === "\0server-only" ? "export {}" : null),
        },
      ],
      logLevel: "error",
    })
  ).module;
const cafes = readData("cafes");
const { default: getOpeningTimes } = await importFromSite(
  "app/utils/getOpeningTimes.ts",
);
const { default: convertSchedule } = await importFromSite(
  "cms/import/convertSchedule.ts",
);
const { default: parseRRule } = await importFromSite("app/utils/parseRRule.ts");
const t = createTranslator({
  locale: "nl",
  messages: JSON.parse(
    fs.readFileSync(path.join(ROOT, "messages/nl.json"), "utf8"),
  ),
  namespace: "openingDays",
});
const schoolHolidays = readData("school-holidays-data");
const today = Temporal.Now.plainDateISO("Europe/Amsterdam");
const inDays = (days) => today.add({ days }).toString();

const findings = []; // { cafe (slug or ""), level, id, text }
const evidence = []; // { cafe, url, title, lines }
// The id should stay the same between runs, to recognize a finding that was there before.
const add = (cafe, level, id, text) =>
  findings.push({
    cafe: cafe?.slug ?? "",
    level,
    id: `${cafe?.slug ?? ""}|${id}`,
    text,
  });

// --- Fetching ---

async function request(url, headers = {}) {
  let error;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          "accept-language": "nl,en;q=0.8",
          ...headers,
        },
        signal: AbortSignal.timeout(20_000),
      });
      const html = await response.text();
      if (response.status < 500)
        return { status: response.status, url: response.url, html };
      error = `HTTP ${response.status}`;
    } catch (cause) {
      error = cause.cause?.code ?? cause.name;
    }
  }
  return { error };
}

const skip = (selector) => ({ selector, format: "skip" });
const toText = (html) =>
  convert(html, {
    wordwrap: false,
    limits: { maxInputLength: 5_000_000 },
    selectors: [
      { selector: "a", options: { ignoreHref: true } },
      ...["h1", "h2", "h3", "h4", "h5", "h6"].map((selector) => ({
        selector,
        options: { uppercase: false },
      })),
      ...["img", "nav", "header", "form"].map(skip),
    ],
  });
const getTitle = (html) =>
  convert(html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "", { wordwrap: false })
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

// Different sites at the same time, but a single site gets one request at a time.
async function forEachLink(links, callback) {
  const bySite = Map.groupBy(links, ([url]) => u.getSite(url));
  await Promise.all(
    [...bySite.values()].map(async (group) => {
      // repaircafe.org has a page for nearly every Repair Café, three at a time is still polite.
      const queue = [...group];
      const workers = Array.from(
        { length: group.length > 10 ? 3 : 1 },
        async () => {
          while (queue.length) await callback(...queue.shift());
        },
      );
      await Promise.all(workers);
    }),
  );
}

// --- Checks ---

const isSocial = (url) =>
  /(^|\.)(facebook|instagram|linkedin)\.com$/.test(new URL(url).hostname);

// Returns the text of the page, if it could be read.
async function checkLink(url, users) {
  const addAll = (level, id, text) =>
    users.forEach((cafe) => add(cafe, level, `${id}|${url}`, text));

  // Social media hide nearly everything from scripts, even whether a page exists.
  if (isSocial(url)) {
    addAll("manual", "social", `Social media needs a login: ${url}`);
    return;
  }

  const page = await request(url);
  if (page.error) {
    addAll("problem", "link", `Doesn't load (${page.error}): ${url}`);
    return;
  }
  if ([401, 403, 429].includes(page.status)) {
    addAll("manual", "blocked", `Blocks scripts (HTTP ${page.status}): ${url}`);
    return;
  }
  if (page.status >= 400) {
    addAll("problem", "link", `Broken link (HTTP ${page.status}): ${url}`);
    return;
  }

  // Hijacked sites sometimes only redirect visitors that come from a search engine.
  const isOrgPage = u.getSite(url) === "repaircafe.org";
  const fromGoogle = isOrgPage
    ? page
    : await request(url, { referer: "https://www.google.com/" });
  const title = getTitle(page.html);
  const text = toText(page.html);
  const elsewhere = [page, fromGoogle].find(
    (result) => result.url && u.getSite(result.url) !== u.getSite(url),
  );
  const spamSigns = u.findSpamSigns(title, text);
  if (elsewhere) {
    addAll(
      "problem",
      "redirect",
      `Ends up on another site, possibly hijacked: ${url} → ${new URL(elsewhere.url).origin} ("${getTitle(elsewhere.html)}")`,
    );
    return;
  }
  if (spamSigns.length) {
    addAll(
      "problem",
      "spam",
      `Looks like spam, it ${spamSigns.join(" and ")}: ${url} ("${title}")`,
    );
    return;
  }
  if (new URL(url).pathname.length > 1 && new URL(page.url).pathname === "/") {
    addAll("problem", "gone", `Page is gone, it leads to the homepage: ${url}`);
  }
  // The link still works, but only as long as the redirect does
  else if (isOrgPage && u.normalizeLink(page.url) !== u.normalizeLink(url)) {
    addAll(
      "data",
      "moved",
      `Page has moved, update our link: ${url} → ${page.url}`,
    );
  }
  return { text, title, html: page.html };
}

function compareTimes(cafe, url, found, description) {
  const missing = u
    .getTimeRanges(cafe)
    .filter((range) => !found.includes(range));
  if (!found.length || !missing.length) return;
  add(
    cafe,
    "different",
    `times|${url}|${found}`,
    `Times: we have ${missing.join(", ")}, ${description} has ${found.join(", ")}: ${url}`,
  );
}

function checkOrgPage(cafe, url, { text, html }, shared) {
  const section = (names) =>
    text
      .match(
        new RegExp(
          `^(?:${names})\\s*\\n+([\\s\\S]*?)(?=\\n+(?:Website|Facebook|Instagram|LinkedIn|Contactpersoon|Contact person|Type Café|Telefoonnummer|Phone number|E-mail|Email|Informatie|Information|Openingstijden|Opening hours)\\b|(?![\\s\\S]))`,
          "m",
        ),
      )?.[1]
      .trim() ?? "";
  const opening =
    section("Openingstijden|Opening hours") ||
    section("Informatie|Information");
  const name = "repaircafe.org";

  compareTimes(cafe, url, u.findTimeRanges(opening), name);

  const days = u.findWeekdays(opening);
  const missingDays = u
    .getRuleDays(cafe.rrule)
    .filter((day) => !days.includes(day));
  if (days.length && missingDays.length)
    add(
      cafe,
      "different",
      `days|${url}|${days}`,
      `Days: we have ${u.getRuleDays(cafe.rrule)}, ${name} has ${days}: ${url}`,
    );

  const address = section("Adres|Address").split("\n")[0];
  // A page for several Repair Cafés has a single address
  if (address && !shared && u.isSameAddress(address, cafe.address) === false)
    add(
      cafe,
      "different",
      `address|${url}|${address}`,
      `Address: we have "${cafe.address}", ${name} has "${address}": ${url}`,
    );

  const emails = [...html.matchAll(/email-protection#([0-9a-f]{6,})/g)].map(
    (match) => u.decodeCloudflareEmail(match[1]),
  );
  const ours = cafe.email
    .toLowerCase()
    .split(/[,;\s]+/)
    .filter(Boolean);
  if (
    emails.length &&
    ours.length &&
    !emails.some((email) => ours.includes(email))
  )
    add(
      cafe,
      "different",
      `email|${url}`,
      `Email: ${name} lists another address than we do: ${url}`,
    );

  // Their page can still link to a website that we removed, for example because it was hijacked
  const website = section("Website").split("\n")[0];
  const known = [SITE, ...Object.values(cafe.links ?? {})].map(u.getSite);
  if (URL.canParse(website) && !known.includes(u.getSite(website)))
    add(
      cafe,
      "info",
      `website|${url}|${website}`,
      `${name} lists a website that we don't: ${website} (on ${url})`,
    );

  const lines = u.findClosureLines(opening);
  if (lines.length) evidence.push({ cafe: cafe.slug, url, lines });

  const years = u.getYearsInactive(text);
  if (years >= 2)
    add(
      cafe,
      "info",
      `inactive|${url}`,
      `Hasn't touched its page on ${name} for about ${Math.floor(years)} years: ${url}`,
    );
}

function checkWebsite(cafe, url, { text, title }) {
  const repairText = u.findRepairText(text);
  if (!repairText)
    add(
      cafe,
      "info",
      `no-repair|${url}`,
      `Doesn't mention repairing: ${url} ("${title}")`,
    );
  compareTimes(
    cafe,
    url,
    u.findTimeRanges(repairText),
    "the website (near a mention of repairing)",
  );
  const lines = u.findClosureLines(text);
  if (lines.length) evidence.push({ cafe: cafe.slug, url, lines });
}

async function checkLinks() {
  const links = new Map(); // url → cafes
  const addUser = (url, cafe) =>
    links.set(url, [...(links.get(url) ?? []), cafe]);
  for (const cafe of cafes) {
    const inText = cafe.moreInfo.nl.match(/https?:\/\/[^\s)\]]+/g) ?? [];
    for (const url of new Set([
      ...Object.values(cafe.links ?? {}),
      ...Object.values(cafe.socials ?? {}),
      ...inText,
    ]))
      addUser(url, cafe);
  }
  for (const festival of readData("festivals")) {
    if (
      festival.link &&
      festival.dates.some((date) => date >= today.toString())
    )
      addUser(festival.link, null);
  }

  await forEachLink([...links], async (url, users) => {
    const page = await checkLink(url, users);
    if (!page) return;
    for (const cafe of users.filter(Boolean)) {
      if (url === cafe.links?.orgPage)
        checkOrgPage(cafe, url, page, users.length > 1);
      else checkWebsite(cafe, url, page);
    }
  });
}

// Compare the lists of Repair Cafés in both directions.
async function checkOrgList() {
  const response = await request(ORG_MAP);
  let list;
  try {
    list = JSON.parse(response.html);
  } catch {
    add(
      null,
      "manual",
      "org-map",
      `Couldn't read the map of repaircafe.org: ${ORG_MAP}`,
    );
    return;
  }
  const listed = new Set(list.map(({ link }) => u.normalizeLink(link)));
  const ours = new Set(
    cafes.flatMap(({ links }) =>
      links?.orgPage ? [u.normalizeLink(links.orgPage)] : [],
    ),
  );
  const elsewhere = [];
  for (const { link, name, address } of list) {
    // The organisation itself is on the map as well
    if (
      ours.has(u.normalizeLink(link)) ||
      /\/(martine|repair-cafe-international)\/?$/.test(link)
    )
      continue;
    const sameAddress = cafes.find((cafe) =>
      u.isSameAddress(cafe.address, address),
    );
    if (sameAddress)
      add(
        sameAddress,
        "data",
        `org-link|${link}`,
        `Same address on repaircafe.org, but we don't link to it: ${link}`,
      );
    else if (!OUR_AREA.test(address)) elsewhere.push(`${name}: ${link}`);
    else
      add(
        null,
        "info",
        `org-extra|${link}`,
        `Only on repaircafe.org: ${name}, ${address}: ${link}`,
      );
  }
  if (elsewhere.length)
    add(
      null,
      "info",
      "org-elsewhere",
      `Nearby on repaircafe.org, but outside Amsterdam: ${elsewhere.join("; ")}`,
    );
  for (const cafe of cafes) {
    const page = cafe.links?.orgPage;
    if (page && !listed.has(u.normalizeLink(page)))
      add(
        cafe,
        "problem",
        `org-gone|${page}`,
        `Missing from the list of Repair Cafés on repaircafe.org, moved or removed: ${page}`,
      );
  }
}

async function checkAgenda() {
  const { getOpenings } = await importFromSite("cms/utils/openingDays.ts");
  const day = ({ date }) => date.toString();

  for (const cafe of cafes) {
    const all = getOpenings(
      convertSchedule(cafe),
      today,
      today.add({ months: MONTHS_AHEAD }),
    ).sort((a, b) => Temporal.PlainDate.compare(a.date, b.date));
    const open = all.filter((event) => !event.closedCause);
    if (!open.length) {
      const causes = [...new Set(all.map((event) => event.closedCause))].join(
        ", ",
      );
      add(
        cafe,
        "info",
        "no-dates",
        `No dates in the next ${MONTHS_AHEAD} months${causes ? ` (${causes})` : ""}. Is it still active?`,
      );
    }

    // Their text says closed, but the agenda shows them as open
    const mentioned = u.findMentionedHolidays(cafe.closed.nl);
    for (const holiday of schoolHolidays.filter(({ name }) =>
      mentioned.includes(name),
    )) {
      const dates = open
        .map(day)
        .filter((date) => date >= holiday.startDate && date <= holiday.endDate);
      if (dates.length)
        add(
          cafe,
          "data",
          `closed-text|${holiday.name}|${holiday.startDate}`,
          `Closed text says "${cafe.closed.nl.replace(/\s+/g, " ")}", but we show it as open during the ${holiday.name} on ${dates.join(", ")}`,
        );
    }

    // A long closure that's about to end: do they really start again?
    for (const range of cafe.closedRanges.map(u.getYearRange)) {
      if (
        !range ||
        range.to.toString() < today.toString() ||
        range.to.toString() > inDays(45)
      )
        continue;
      const next = open.map(day).find((date) => date > range.to.toString());
      if (next && range.from.until(range.to).days >= 7)
        add(
          cafe,
          "data",
          `reopen|${range.to}`,
          `Closed until ${range.to}, then open again from ${next}. Is that confirmed?`,
        );
    }
  }

  // An upcoming holiday is the moment to look for closure notices
  for (const holiday of schoolHolidays) {
    if (holiday.endDate < today.toString() || holiday.startDate > inDays(45))
      continue;
    for (const cafe of cafes) {
      const dates = (bySlug.get(cafe.slug) ?? [])
        .filter((event) => !event.closedCause)
        .map(day)
        .filter((date) => date >= holiday.startDate && date <= holiday.endDate);
      if (dates.length)
        add(
          cafe,
          "manual",
          `holiday|${holiday.startDate}`,
          `Shown as open during the ${holiday.name} (${holiday.startDate} to ${holiday.endDate}): ${dates.join(", ")}`,
        );
    }
  }
}

function checkData() {
  const old = [];
  for (const cafe of cafes) {
    const { rrule, startTime, endTime } = cafe;
    if (
      new Set([rrule, startTime, endTime].map((list) => list.length)).size > 1
    )
      add(cafe, "data", "lengths", "The number of rules and times differ");
    rrule
      .filter((rule) => !parseRRule(rule))
      .forEach((rule) =>
        add(
          cafe,
          "data",
          `rrule|${rule}`,
          `We can't describe this rule yet, so visitors only see the times: ${rule}`,
        ),
      );
    u.getTimeRanges(cafe)
      .filter((range) => range.slice(0, 5) >= range.slice(6))
      .forEach((range) =>
        add(cafe, "data", `time|${range}`, `Ends before it starts: ${range}`),
      );
    if (!cafe.email) add(cafe, "data", "email", "No email address");
    if (!cafe.verified) add(cafe, "data", "verified", "Not verified");
    if (!cafe.coordinate?.length)
      add(cafe, "data", "coordinate", "No coordinates, so not on the map");

    const passed = [
      ...cafe.closedRanges.filter(
        (range) => u.getYearRange(range)?.to.toString() < today.toString(),
      ),
      ...cafe.exceptions.filter((date) => date < today.toString()),
    ];
    if (passed.length) old.push(`${cafe.name} (${passed.join(", ")})`);
  }
  if (old.length)
    add(
      null,
      "info",
      "old-dates",
      `Passed dates that can be removed from the spreadsheet: ${old.join("; ")}`,
    );

  for (const [name, command] of [
    ["holidays-data", "update-holidays-data"],
    ["school-holidays-data", "update-holidays-data"],
    ["ramadan-data", "update-ramadan-data"],
  ]) {
    const last = readData(name)
      .map(({ endDate }) => endDate)
      .sort()
      .at(-1);
    if (last < inDays(365))
      add(
        null,
        "data",
        name,
        `${name}.json ends at ${last}, run: npm run ${command}`,
      );
  }
}

// Is the last update of the data published?
async function checkLive() {
  const url = `${SITE}/api/cafes.json`;
  const response = await request(url);
  try {
    const live = new Map(
      JSON.parse(response.html).map((cafe) => [cafe.slug, cafe]),
    );
    for (const cafe of cafes) {
      const other = live.get(cafe.slug);
      const fields = [
        "address",
        "rrule",
        "startTime",
        "endTime",
        "closedRanges",
        "exceptions",
        "closed",
        "links",
        "socials",
      ];
      const changed = other
        ? fields.filter(
            (field) =>
              JSON.stringify(other[field]) !== JSON.stringify(cafe[field]),
          )
        : ["everything"];
      if (changed.length)
        add(
          cafe,
          "data",
          `live|${changed}`,
          `The live website differs from cafes.json: ${changed.join(", ")}`,
        );
    }
  } catch {
    add(
      null,
      "problem",
      "live",
      `Can't read our own API (${response.error ?? response.status}): ${url}`,
    );
  }
}

// --- Report ---

function writeReport() {
  fs.mkdirSync(OUTPUT, { recursive: true });
  const stateFile = path.join(OUTPUT, "findings.json");
  const before = fs.existsSync(stateFile)
    ? JSON.parse(fs.readFileSync(stateFile, "utf8"))
    : {};
  const firstRun = !fs.existsSync(stateFile);
  const state = Object.fromEntries(
    findings.map(({ id }) => [id, before[id] ?? today.toString()]),
  );
  const order = Object.keys(LEVELS);
  const describe = ({ level, id, text }) => {
    const since =
      state[id] === today.toString()
        ? firstRun
          ? ""
          : " **(new)**"
        : ` (since ${state[id]})`;
    return `- ${LEVELS[level]}${since}: ${text}`;
  };
  const sorted = (list) =>
    list.toSorted((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  const count = (level) =>
    findings.filter((finding) => finding.level === level).length;
  const groups = cafes
    .map((cafe) => ({
      cafe,
      list: sorted(findings.filter((finding) => finding.cafe === cafe.slug)),
    }))
    .filter(({ list }) => list.length)
    .sort(
      (a, b) => order.indexOf(a.list[0].level) - order.indexOf(b.list[0].level),
    );

  const lines = [
    `# Health check ${today}`,
    "",
    order.map((level) => `${LEVELS[level]}: ${count(level)}`).join(" · "),
    "",
    "A finding means: have a look or ask the Repair Café. Their website can be the one that's wrong.",
    "",
    "## General",
    "",
    ...sorted(findings.filter((finding) => !finding.cafe)).map(describe),
  ];
  for (const { cafe, list } of groups) {
    const links = {
      "our page": `${SITE}/cafe/${cafe.slug}`,
      ...cafe.links,
      ...cafe.socials,
    };
    lines.push(
      "",
      `## ${cafe.name}`,
      "",
      `${cafe.address} · ${getOpeningTimes(convertSchedule(cafe), t, "nl")
        .map(({ days, time }) => `${days} ${time}`)
        .join(" · ")}`,
      "",
      ...Object.entries(links).map(([name, url]) => `- ${name}: ${url}`),
      "",
      ...list.map(describe),
    );
    for (const { url, lines: quotes } of evidence.filter(
      (item) => item.cafe === cafe.slug,
    ))
      lines.push(
        `- Lines to read on ${url}:`,
        ...quotes.map((quote) => `  - "${quote}"`),
      );
  }
  const solved = Object.keys(before).filter((id) => !(id in state));
  if (solved.length)
    lines.push("", "## No longer found", "", ...solved.map((id) => `- ${id}`));

  fs.writeFileSync(path.join(OUTPUT, "report.md"), lines.join("\n") + "\n");
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2) + "\n");
  console.log(
    order.map((level) => `${LEVELS[level]}: ${count(level)}`).join("\n"),
  );
  console.log(
    `\nReport: ${path.relative(process.cwd(), path.join(OUTPUT, "report.md"))}`,
  );
}

const { values: args } = parseArgs({ options: { link: { type: "string" } } });
if (args.link) {
  const page = await checkLink(args.link, [null]);
  findings.forEach(({ level, text }) =>
    console.log(`${LEVELS[level]}: ${text}`),
  );
  if (page)
    console.log(
      `Loads: "${page.title}"`,
      u.findTimeRanges(page.text),
      u.findClosureLines(page.text),
    );
  process.exit(0);
}

checkData();
await Promise.all([checkAgenda(), checkLinks(), checkOrgList(), checkLive()]);
writeReport();
// Vite keeps the process alive
process.exit(0);
