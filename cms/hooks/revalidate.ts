import { revalidateTag } from "next/cache";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  PayloadRequest,
} from "payload";
import type { CollectionWithPages } from "../pagePaths";

/** What the website remembers from the database, see cached() in app/data/database.ts */
export type CacheTag =
  "cafes" | "donations" | "festivals" | "pages" | "redirects";

/** Lets the website get the new data on the next visit, also on static pages like the sitemap. */
function revalidate(tag: CacheTag) {
  // Scripts, like the import, run outside of Next.js and can't reach its cache
  if (process.env.NEXT_RUNTIME) revalidateTag(tag, { expire: 0 });
}

/** For collections without drafts, where every change counts. */
export function revalidateHooks(tag: CacheTag) {
  const afterChange: CollectionAfterChangeHook = ({ doc }) => {
    revalidate(tag);
    return doc;
  };
  const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
    revalidate(tag);
    return doc;
  };
  return { afterChange: [afterChange], afterDelete: [afterDelete] };
}

/** For collections with drafts. Only for changes to what's published, visitors don't see the rest. */
export function revalidatePublishedHooks(collection: CollectionWithPages) {
  const getContextKey = (id: number | string) =>
    `wasPublished:${collection}:${id}`;

  // The hooks get the latest draft, so what's published has to be looked up
  const isPublished = async (req: PayloadRequest, id: number | string) => {
    const { _status } = await req.payload.findByID({
      collection,
      id,
      depth: 0,
      draft: false,
      overrideAccess: true,
      req,
      select: { _status: true },
    });
    return _status === "published";
  };

  const beforeChange: CollectionBeforeChangeHook = async ({
    data,
    operation,
    originalDoc,
    req,
  }) => {
    if (operation === "update" && data._status !== "published") {
      const wasPublished = await isPublished(req, originalDoc.id);
      // Not in one line with the await, since looking it up replaces req.context
      req.context[getContextKey(originalDoc.id)] = wasPublished;
    }
    return data;
  };

  const afterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
    const contextKey = getContextKey(doc.id);
    const wasPublished = req.context[contextKey];
    delete req.context[contextKey];
    // Unpublishing and saving a draft look the same here. Only after saving a draft it's still
    // published.
    if (
      doc._status === "published" ||
      (wasPublished && !(await isPublished(req, doc.id)))
    )
      revalidate(collection);
    return doc;
  };

  const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
    if (doc._status === "published") revalidate(collection);
    return doc;
  };

  return {
    beforeChange: [beforeChange],
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  };
}
