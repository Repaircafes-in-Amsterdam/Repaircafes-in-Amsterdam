// Pure helpers of the health check, see index.mjs.

const WEEKDAYS = [
  ["MO", /\b(maandag|monday|ma\b)/i],
  ["TU", /\b(dinsdag|tuesday|di\b)/i],
  ["WE", /\b(woensdag|wednesday|wo\b)/i],
  ["TH", /\b(donderdag|thursday|do\b)/i],
  ["FR", /\b(vrijdag|friday|vr\b)/i],
  ["SA", /\b(zaterdag|saturday|za\b)/i],
  ["SU", /\b(zondag|sunday|zo\b)/i],
];

// The days mentioned in a text, like ["MO", "FR"].
export function findWeekdays(text) {
  return WEEKDAYS.filter(([, pattern]) => pattern.test(text)).map(
    ([day]) => day,
  );
}

// The days of opening times, like ["MO", "FR"].
export function getRuleDays(openingTimes) {
  const days = openingTimes.flatMap(
    ({ rrule }) => rrule.match(/BYDAY=([^;]+)/)?.[1].match(/[A-Z]{2}/g) ?? [],
  );
  return [...new Set(days)];
}

const TIME = String.raw`(\d{1,2})(?:[:.](\d{2}))?\s*(uur|u\b|h\b)?`;
const TIME_RANGE = new RegExp(
  String.raw`(?<![\d.:/-])${TIME}\s*(?:-|–|—|\btot\b|\ben\b|\bto\b|\buntil\b|\btill\b)\s*${TIME}(?![\d/-])`,
  "gi",
);

const pad = (value) => String(value).padStart(2, "0");

// The time ranges in a text, like ["10:00-12:30"]. Understands "10:00 tot 12.30u" and "15 tot 18 uur".
export function findTimeRanges(text) {
  const ranges = [];
  for (const match of text.matchAll(TIME_RANGE)) {
    const [, h1, m1, u1, h2, m2, u2] = match;
    // Without minutes or "uur" it could be anything, like "1 - 3 personen".
    if (!m1 && !m2 && !u1 && !u2) continue;
    if (+h1 > 24 || +h2 > 24 || +(m1 ?? 0) > 59 || +(m2 ?? 0) > 59) continue;
    const range = `${pad(h1)}:${m1 ?? "00"}-${pad(h2)}:${m2 ?? "00"}`;
    if (range.slice(0, 5) < range.slice(6)) ranges.push(range);
  }
  return [...new Set(ranges)];
}

// The time ranges of opening times, written like those of findTimeRanges.
export function getTimeRanges(openingTimes) {
  const ranges = openingTimes.map(
    ({ startTime, endTime }) => `${startTime}-${endTime}`,
  );
  return [...new Set(ranges)];
}

// "www.dock.nl" and "dock.nl" are the same site, "dock.nl" and "casino.com" aren't.
export function getSite(url) {
  return new URL(url).hostname.split(".").slice(-2).join(".");
}

export function normalizeLink(url) {
  return url
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?/, "")
    .replace(/^repaircafe\.org\/en\//, "repaircafe.org/")
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "");
}

// The parts with a house number, like ["rijnstraat115"] for "Huis van de Wijk, Rijnstraat 115".
function getAddressKeys(address) {
  return address.split(",").flatMap((part) => {
    const [, street, number] = part.match(/^\s*(\D*?)\s*(\d+)/) ?? [];
    return street
      ? [street.toLowerCase().replace(/[^\p{L}]/gu, "") + number]
      : [];
  });
}

// Whether two differently written addresses are the same place. Undefined when one has no house number.
export function isSameAddress(a, b) {
  const [first, second] = [getAddressKeys(a), getAddressKeys(b)];
  if (!first.length || !second.length) return undefined;
  return first.some((key) => second.includes(key));
}

const SPAM_WORDS =
  /\b(casino|slots|slot gacor|situs slot|togel|judi|poker|betting|jackpot|viagra|cialis|escort|porn|xxx|replica watches|payday loan|crypto airdrop|domain (is )?for sale|buy this domain|domein(naam)? (is )?te koop|parked domain)\b/i;
const OTHER_SCRIPT =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Cyrillic}\p{Script=Hangul}]/gu;

// Why a page looks like spam. It won't catch everything: the titles in the report need a human look.
export function findSpamSigns(title, text) {
  const signs = [];
  const word = `${title}\n${text}`.match(SPAM_WORDS)?.[0];
  if (word) signs.push(`mentions "${word}"`);
  const otherScript = text.match(OTHER_SCRIPT)?.length ?? 0;
  if (otherScript > 200 && otherScript > text.length * 0.1)
    signs.push("is mostly in a non-Latin script");
  return signs;
}

const CLOSURE =
  /\b(gesloten|dicht|vakantie|kerst\w*|feestdagen|nieuwjaar|zomerstop|vervalt|gaat niet door|gestopt|stopt|verhuisd?|nieuwe locatie|gewijzigde|closed|cancelled|moved|holidays?)\b/i;

// Lines about closures and moves, as evidence to read. Not every line is about the Repair Café.
export function findClosureLines(text, limit = 6) {
  const lines = text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length < 600 && CLOSURE.test(line));
  return [...new Set(lines)].slice(0, limit).map((line) => line.slice(0, 220));
}

// The text around every mention of repairing, where times are likely about the Repair Café.
export function findRepairText(text) {
  const lines = text.split("\n").filter((line) => line.trim());
  const picked = new Set();
  lines.forEach((line, i) => {
    if (!/repair|reparatie|repareren/i.test(line)) return;
    for (let j = i - 5; j <= i + 5; j++) if (lines[j]) picked.add(j);
  });
  return [...picked]
    .sort((a, b) => a - b)
    .map((i) => lines[i])
    .join("\n");
}

// Decode the email addresses that Cloudflare hides from scripts.
export function decodeCloudflareEmail(encoded) {
  const bytes = encoded.match(/../g).map((byte) => parseInt(byte, 16));
  return decodeURIComponent(
    bytes
      .slice(1)
      .map((byte) => `%${pad((byte ^ bytes[0]).toString(16))}`)
      .join(""),
  )
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(+code))
    .toLowerCase();
}

// "Actief 1 jaar, 3 maanden geleden" → 1.25
export function getYearsInactive(text) {
  const line = text.match(/^(?:Actief|Active) (.*?)(?:geleden|ago)/m)?.[1];
  if (!line) return undefined;
  const years = +(line.match(/(\d+) (?:jaar|jaren|year)/)?.[1] ?? 0);
  const months = +(line.match(/(\d+) (?:maand|month)/)?.[1] ?? 0);
  // Pages that were never used say 25 years
  return years > 20 ? undefined : years + months / 12;
}

// The CMS stores days as noon UTC. Days like "2027-01-05" can be compared as text.
export const toDay = (value) => value.slice(0, 10);

// The first and last day of a closed period, undefined for periods that return every year.
export function getPeriodDays({ from, until, yearly }) {
  if (yearly) return undefined;
  return { from: toDay(from), to: toDay(until || from) };
}

// The links of a Repair Café that are filled in, like { orgPage, website }.
export function getLinks({ orgPage, website, instagram, facebook }) {
  return Object.fromEntries(
    Object.entries({ orgPage, website, instagram, facebook }).filter(
      ([, url]) => url,
    ),
  );
}

// The school holidays a "closed" text refers to, also when written loosely like "met kerst".
export function findMentionedHolidays(closed) {
  const text = closed.toLowerCase();
  return [
    [
      /kerst|nieuwjaar|jaarwisseling|laatste week van het jaar/,
      "Kerstvakantie",
    ],
    [/zomer/, "Zomervakantie"],
    [/herfst/, "Herfstvakantie"],
    [/voorjaar/, "Voorjaarsvakantie"],
    [/meivakantie/, "Meivakantie"],
  ]
    .filter(([pattern]) => pattern.test(text))
    .map(([, name]) => name);
}
