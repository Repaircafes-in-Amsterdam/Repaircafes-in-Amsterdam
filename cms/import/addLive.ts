import type { Payload } from "payload";
import { type CollectionWithPages, collectionsWithPages } from "../pagePaths";
import { convertLive, type GetLocalId, type LiveDoc } from "./convertLive";
import { inTransaction } from "./inTransaction";

type LiveDocs = Record<CollectionWithPages, LiveDoc[]>;

type Result = {
  added: string[];
  skipped: string[];
  failed: { slug: string; reason: string }[];
  /** The words of links to something that isn't in this database */
  removedLinks: { slug: string; links: string[] }[];
};

/**
 * Publishes what comes from the live website. Skips what's already there, by its slug, so it never
 * overwrites edits. The hooks don't send emails for this, since there's no user who submits or approves
 * something, and don't make redirects, since nothing had another slug before.
 */
export async function addLive(
  payload: Payload,
  live: LiveDocs,
): Promise<Record<CollectionWithPages, Result>> {
  // From the ids of the live website to the ones in this database
  const ids: Record<CollectionWithPages, Map<number, number>> = {
    cafes: new Map(),
    festivals: new Map(),
    pages: new Map(),
  };

  /** Saves all of them or nothing, and tries again without the one that fails. */
  async function addTogether(
    collection: CollectionWithPages,
    docs: LiveDoc[],
    result: Result,
  ): Promise<void> {
    if (!docs.length) return;
    const { fields } = payload.collections[collection].config;
    let current = docs[0];
    try {
      const { newIds, removedLinks } = await inTransaction(
        payload,
        async (req) => {
          const shared = {
            req,
            collection,
            depth: 0,
            overrideAccess: true,
          } as const;
          // All of them first, since they can link to each other
          const newIds = new Map<number, number>();
          for (const doc of docs) {
            current = doc;
            const { id } = await payload.create({
              ...shared,
              locale: "nl",
              draft: true,
              data: {
                slug: doc.slug,
                generateSlug: false,
                _status: "draft",
              } as never,
            });
            newIds.set(doc.id, id);
          }

          const getLocalId: GetLocalId = (relationTo, liveId) =>
            (relationTo === collection ? newIds.get(liveId) : undefined) ??
            ids[relationTo]?.get(liveId);
          const removedLinks: Result["removedLinks"] = [];
          for (const doc of docs) {
            current = doc;
            const converted = convertLive(doc, fields, getLocalId);
            const { nl, en } = converted.data;
            const id = newIds.get(doc.id)!;
            await payload.update({
              ...shared,
              id,
              locale: "nl",
              // Publishing also needs the translations below
              draft: true,
              data: { ...nl, _status: "draft" } as never,
            });
            await payload.update({
              ...shared,
              id,
              locale: "en",
              data: { ...en, _status: "published" } as never,
            });
            if (converted.removedLinks.length)
              removedLinks.push({
                slug: doc.slug,
                links: converted.removedLinks,
              });
          }
          return { newIds, removedLinks };
        },
      );
      for (const [liveId, id] of newIds) ids[collection].set(liveId, id);
      result.added.push(...docs.map(({ slug }) => slug));
      result.removedLinks.push(...removedLinks);
    } catch (error) {
      result.failed.push({
        slug: current.slug,
        reason: error instanceof Error ? error.message : "unknown error",
      });
      await addTogether(
        collection,
        docs.filter((doc) => doc !== current),
        result,
      );
    }
  }

  async function addCollection(
    collection: CollectionWithPages,
  ): Promise<Result> {
    const result: Result = {
      added: [],
      skipped: [],
      failed: [],
      removedLinks: [],
    };
    const { docs: existing } = await payload.find({
      collection,
      depth: 0,
      overrideAccess: true,
      pagination: false,
      select: { slug: true },
    });
    const existingIds = new Map(existing.map(({ id, slug }) => [slug, id]));
    const missing: LiveDoc[] = [];
    for (const doc of live[collection]) {
      const id = existingIds.get(doc.slug);
      if (id) {
        ids[collection].set(doc.id, id);
        result.skipped.push(doc.slug);
      } else missing.push(doc);
    }

    // Only pages have links to others
    const groups = collection === "pages" ? [missing] : missing.map((d) => [d]);
    for (const docs of groups) await addTogether(collection, docs, result);
    return result;
  }

  // In this order, since the pages can link to the others
  const results = {} as Record<CollectionWithPages, Result>;
  for (const collection of collectionsWithPages)
    results[collection] = await addCollection(collection);
  return results;
}
