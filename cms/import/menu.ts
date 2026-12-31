// Imports the menu that used to be in the code: `npm run import-menu`. Do that after `npm run import-pages`,
// since it links to some of those. Does nothing when there's already a menu, so it never overwrites edits.
import config from "@payload-config";
import { getPayload } from "payload";
import { addMenu } from "./addMenu";

const payload = await getPayload({ config });
console.log(
  (await addMenu(payload))
    ? "Imported the menu"
    : "Skipped the menu, it already exists",
);
process.exit(0);
