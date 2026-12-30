// Imports the pages that used to be in the code: `npm run import-pages`.
// Skips pages that are already in the CMS, so it never overwrites edits.
import config from "@payload-config";
import { getPayload } from "payload";
import { pageContents } from "../pageContents";
import { addPages } from "./addPages";

const payload = await getPayload({ config });
const skipped = await addPages(payload);
for (const slug of skipped) console.log(`Skipped ${slug}, it already exists`);
console.log(
  `Imported ${pageContents.length - skipped.length} of ${pageContents.length} pages`,
);
process.exit(0);
