// Imports the festivals that were exported from the spreadsheet: `npm run import-festivals`.
// Skips festivals that are already in the CMS, so it never overwrites edits.
import config from "@payload-config";
import { getPayload } from "payload";
import type { MultilingualData } from "@/app/types";
import type { Festival } from "../payload-types";
import data from "../../data/data/festivals.json";

// What the spreadsheet has
type SheetFestival = {
  name: string;
  slug: string;
  district: string;
  location: string;
  address: string;
  dates: string[];
  startTime: string;
  endTime: string;
  link: string;
  description: MultilingualData;
};

const payload = await getPayload({ config });
const festivals = data as SheetFestival[];
let created = 0;

for (const { description, dates, address, district, ...rest } of festivals) {
  const { slug } = rest;
  const { totalDocs } = await payload.count({
    collection: "festivals",
    overrideAccess: true,
    where: { slug: { equals: slug } },
  });
  if (totalDocs > 0) {
    console.log(`Skipped ${slug}, it already exists`);
    continue;
  }

  const { id } = await payload.create({
    collection: "festivals",
    locale: "nl",
    overrideAccess: true,
    data: {
      ...rest,
      // Otherwise the slug is generated from the name
      generateSlug: false,
      dates: dates.map((date) => ({ date: `${date}T12:00:00.000Z` })),
      // The city has its own field now
      address: address.replace(/,\s*Amsterdam$/, ""),
      city: "Amsterdam",
      district: district as Festival["district"],
      description: description.nl,
      _status: "published",
    },
  });
  await payload.update({
    collection: "festivals",
    id,
    locale: "en",
    overrideAccess: true,
    data: { description: description.en, _status: "published" },
  });
  created++;
}

console.log(`Imported ${created} of ${festivals.length} festivals`);
process.exit(0);
