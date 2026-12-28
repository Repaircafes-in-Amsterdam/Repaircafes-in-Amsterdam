// Imports the Repair Cafés from the Data sheet of the spreadsheet: `npm run import-cafes`.
// That sheet has private details, so they go straight into the database and are never logged.
// Skips cafés that are already in the CMS, so it never overwrites edits. One that can't be published, for
// example because a translation is missing, stays a draft.
import { isDeepStrictEqual } from "node:util";
import config from "@payload-config";
import { GoogleSpreadsheet } from "google-spreadsheet";
import { getPayload } from "payload";
import slugify from "slugify";
import cafesData from "../../data/data/cafes.json";
import manualMapData from "../../data/data/manual-map-data.json";
import mapData from "../../data/data/map-data.json";
import getAuth from "../../data/getAuth.mjs";
import convertCafe, { type CafeRow } from "./convertCafe";
import convertSchedule from "./convertSchedule";
import type { SheetCafe } from "./types";

const SPREADSHEET = "1LYn_GX0iwo5IaJCk8wada3FjbwI_gpUprs9prWp0pIQ";
const DATA_SHEET_ID = 0;

type ConvertedCafe = ReturnType<typeof convertCafe>;

const currentCafes = new Map(
  (cafesData as SheetCafe[]).map((cafe) => [cafe.name, cafe]),
);

function getCoordinate({ address, orgPage }: ConvertedCafe["data"]) {
  const manual = (manualMapData as Record<string, number[]>)[address];
  if (manual?.length) return manual;
  const link = orgPage.replace(/\/$/, "");
  return mapData
    .find((item) => item.link === link)
    ?.coordinate?.split(",")
    .map(Number);
}

/** The public fields that differ from what's on the website now. */
function findDifferences({ data, texts }: ConvertedCafe, current: SheetCafe) {
  const { openingTimes, closedDuring, closedPeriods, extraDates } = data;
  const padded = (times: string[]) =>
    times.map((time) => time.padStart(5, "0"));
  const pairs: Record<string, [unknown, unknown]> = {
    address: [data.address, current.address],
    district: [data.district, current.district],
    email: [data.email ?? "", current.email],
    website: [data.website, current.links?.website ?? ""],
    orgPage: [data.orgPage, current.links?.orgPage ?? ""],
    instagram: [data.instagram, current.socials?.instagram ?? ""],
    facebook: [data.facebook, current.socials?.facebook ?? ""],
    verified: [data.verified, current.verified],
    schedule: [
      { openingTimes, closedDuring, closedPeriods, extraDates },
      convertSchedule({
        ...current,
        startTime: padded(current.startTime),
        endTime: padded(current.endTime),
      }),
    ],
  };
  for (const locale of ["nl", "en"] as const) {
    const { closedText, doRepair, dontRepair, moreInfo } = texts[locale];
    pairs[`texts (${locale})`] = [
      [closedText, doRepair, dontRepair, moreInfo],
      [
        current.closed[locale],
        current.doRepair[locale],
        current.dontRepair[locale],
        current.moreInfo[locale],
      ],
    ];
  }
  return Object.keys(pairs).filter(
    (field) => !isDeepStrictEqual(...pairs[field]),
  );
}

const doc = new GoogleSpreadsheet(SPREADSHEET, getAuth());
await doc.loadInfo();
const rows = await doc.sheetsById[DATA_SHEET_ID].getRows();
const cafes = rows
  .map((row) => convertCafe(row.toObject() as CafeRow))
  // The rows with totals have no name
  .filter(({ data }) => data.name);

// Compare everything before changing anything
const published = cafes.filter(({ isPublished }) => isPublished);
for (const cafe of published) {
  const current = currentCafes.get(cafe.data.name);
  const differences = current
    ? findDifferences(cafe, current)
    : ["not in cafes.json"];
  if (differences.length)
    console.warn(
      `${cafe.data.name} differs from the website: ${differences.join(", ")}`,
    );
}
for (const name of currentCafes.keys()) {
  if (!published.some(({ data }) => data.name === name))
    console.warn(`${name} is on the website, but not in the spreadsheet`);
}

const payload = await getPayload({ config });
let created = 0;
for (const cafe of cafes) {
  const { data, texts, isPublished, skippedRules } = cafe;
  const { name } = data;
  // Keep the current URLs
  const slug =
    currentCafes.get(name)?.slug ??
    slugify(name, { lower: true, strict: true });
  const { totalDocs } = await payload.count({
    collection: "cafes",
    overrideAccess: true,
    where: { slug: { equals: slug } },
  });
  if (totalDocs > 0) {
    console.log(`Skipped ${slug}, it already exists`);
    continue;
  }

  const coordinate = getCoordinate(data);
  const shared = {
    collection: "cafes",
    overrideAccess: true,
  } as const;
  try {
    const { id } = await payload.create({
      ...shared,
      locale: "nl",
      // Drafts don't have to be complete, and publishing also needs the translations below
      draft: true,
      data: {
        ...data,
        ...texts.nl,
        // Otherwise the slug is generated from the name
        generateSlug: false,
        slug,
        latitude: coordinate?.[0] as number,
        longitude: coordinate?.[1] as number,
        _status: "draft",
      },
    });
    await payload.update({
      ...shared,
      id,
      locale: "en",
      draft: true,
      // Creating it turns a slug like afvalpaleis-(elektra) into afvalpaleis-elektra, so set it again
      data: { ...texts.en, slug, _status: "draft" },
    });
    // Separately, so all texts are kept when it's refused
    if (isPublished)
      await payload.update({
        ...shared,
        id,
        locale: "nl",
        data: { slug, _status: "published" },
      });
  } catch (error) {
    // Only the message, since the error itself can have private details
    console.error(
      `Couldn't import ${name}: ${error instanceof Error ? error.message : "unknown error"}`,
    );
    process.exitCode = 1;
    continue;
  }
  if (skippedRules.length)
    console.warn(
      `${name} has no opening times yet, enter this rule by hand: ${skippedRules.join(", ")}`,
    );
  created++;
}

console.log(
  `Imported ${created} of ${cafes.length} Repair Cafés, of which ${published.length} are on the website`,
);
process.exit();
