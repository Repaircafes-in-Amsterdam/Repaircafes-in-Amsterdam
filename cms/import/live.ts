// Fills a local database with what everyone can see on the live website: `npm run import-live`.
// It uses the public API, so it doesn't need a key and never gets private details or drafts. Skips what's
// already in the CMS, so it never overwrites edits.
import config from "@payload-config";
import { getPayload } from "payload";
import { BASE_URL } from "@/app/constants";
import { isLocalDatabase } from "../environment";
import { collectionsWithPages } from "../pagePaths";
import { addLive } from "./addLive";
import { fetchLive } from "./fetchLive";

const NAMES = { cafes: "Repair Cafés", festivals: "festivals", pages: "pages" };

try {
  // Before connecting, since that already changes the tables
  if (!isLocalDatabase(process.env))
    throw new Error(
      "This only fills a database on your own computer. Set DATABASE_URL in .env.local, see .env.local.example",
    );

  // Everything first, so nothing changes when the website can't be reached
  const [cafes, festivals, pages] = await Promise.all([
    fetchLive("cafes"),
    fetchLive("festivals"),
    fetchLive("pages"),
  ]);
  const payload = await getPayload({ config });
  // The errors are shown below
  payload.logger.level = "silent";
  const results = await addLive(payload, { cafes, festivals, pages });

  for (const collection of collectionsWithPages) {
    const { added, skipped, failed, removedLinks } = results[collection];
    for (const slug of added) console.log(`Added ${slug}`);
    for (const slug of skipped)
      console.log(`Skipped ${slug}, it already exists`);
    for (const { slug, links } of removedLinks)
      console.warn(
        `${slug} has links to something that isn't public or couldn't be imported, only their words are left: ${links.join(", ")}`,
      );
    for (const { slug, reason } of failed) {
      console.error(`Couldn't import ${slug}: ${reason}`);
      process.exitCode = 1;
    }
  }
  console.log(`\nFrom ${BASE_URL}:`);
  for (const collection of collectionsWithPages) {
    const { added, skipped, failed } = results[collection];
    console.log(
      `${NAMES[collection]}: ${added.length} added, ${skipped.length} skipped, ${failed.length} failed`,
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
process.exit();
