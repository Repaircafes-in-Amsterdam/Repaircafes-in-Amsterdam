import type { Payload } from "payload";
import { pageContents, pickLocale } from "../pageContents";
import type { Page } from "../payload-types";

type Block = Page["content"][number];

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

type Request = { transactionID?: number | string };

/** Saves everything or nothing, so an import that failed halfway can be done again. */
async function inTransaction<Result>(
  payload: Payload,
  save: (req: Request) => Promise<Result>,
): Promise<Result> {
  const transactionID = (await payload.db.beginTransaction()) ?? undefined;
  try {
    const result = await save({ transactionID });
    if (transactionID) await payload.db.commitTransaction(transactionID);
    return result;
  } catch (error) {
    if (transactionID) await payload.db.rollbackTransaction(transactionID);
    throw error;
  }
}

/** Publishes the pages of cms/pageContents. Skips the ones that are already there, and returns their slugs. */
export async function addPages(payload: Payload): Promise<string[]> {
  const ids = new Map<string, number>();
  const skipped: string[] = [];

  const getPageId = (slug: string): number => {
    const id = ids.get(slug);
    if (!id) throw new Error(`${slug} should be imported before links to it`);
    return id;
  };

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
      skipped.push(slug);
      continue;
    }

    const content = getContent(getPageId);
    const getData = (locale: "nl" | "en") => ({
      title: title[locale],
      description: description[locale],
      content: pickLocale(content, locale) as Block[],
    });
    ids.set(
      slug,
      await inTransaction(payload, async (req) => {
        const page = await payload.create({
          req,
          collection: "pages",
          depth: 0,
          locale: "nl",
          // Publishing also needs the translation below
          draft: true,
          overrideAccess: true,
          // Otherwise the slug is generated from the title
          data: {
            ...getData("nl"),
            slug,
            generateSlug: false,
            _status: "draft",
          },
        });
        const english = getData("en");
        await payload.update({
          req,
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
        return page.id;
      }),
    );
  }
  return skipped;
}
