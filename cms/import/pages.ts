// Imports the pages that used to be in the code: `npm run import-pages`.
// Skips pages that are already in the CMS, so it never overwrites edits.
import config from "@payload-config";
import { getPayload } from "payload";
import { pageContents, pickLocale } from "../pageContents";
import type { Page } from "../payload-types";

type Block = Page["content"][number];

const payload = await getPayload({ config });
const ids = new Map<string, number>();
let created = 0;

const getPageId = (slug: string): number => {
  const id = ids.get(slug);
  if (!id) throw new Error(`${slug} should be imported before links to it`);
  return id;
};

/** Gives the blocks in one language the ids of the ones that are already saved in another. */
const withIds = (blocks: Block[], saved: Block[]): Block[] =>
  blocks.map((block, index) => {
    const { id, ...savedBlock } = saved[index];
    if (block.blockType !== "faq" || savedBlock.blockType !== "faq")
      return { ...block, id };
    const items = block.items.map((item, index) => ({
      ...item,
      id: savedBlock.items[index].id,
    }));
    return { ...block, id, items };
  });

for (const { slug, title, description, getContent } of pageContents) {
  const { docs } = await payload.find({
    collection: "pages",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    select: { slug: true },
    where: { slug: { equals: slug } },
  });
  if (docs.length) {
    ids.set(slug, docs[0].id);
    console.log(`Skipped ${slug}, it already exists`);
    continue;
  }

  const content = getContent(getPageId);
  const getData = (locale: "nl" | "en") => ({
    title: title[locale],
    description: description[locale],
    content: pickLocale(content, locale) as Block[],
  });
  const page = await payload.create({
    collection: "pages",
    depth: 0,
    locale: "nl",
    // Publishing also needs the translation below
    draft: true,
    overrideAccess: true,
    // Otherwise the slug is generated from the title
    data: { ...getData("nl"), slug, generateSlug: false, _status: "draft" },
  });
  const english = getData("en");
  await payload.update({
    collection: "pages",
    id: page.id,
    locale: "en",
    overrideAccess: true,
    data: {
      ...english,
      content: withIds(english.content, page.content),
      _status: "published",
    },
  });
  ids.set(slug, page.id);
  created++;
}

console.log(`Imported ${created} of ${pageContents.length} pages`);
process.exit(0);
