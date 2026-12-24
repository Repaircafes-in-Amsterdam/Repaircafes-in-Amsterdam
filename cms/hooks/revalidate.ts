import { revalidateTag } from "next/cache";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
} from "payload";

/** What the website remembers from the database, see cached() in app/data/database.ts */
export type CacheTag = "cafes" | "festivals" | "redirects";

/** Lets the website get the new data on the next visit, also on static pages like the sitemap. */
export function revalidateHooks(tag: CacheTag) {
  const revalidate = () => {
    // Scripts, like the import, run outside of Next.js and can't reach its cache
    if (process.env.NEXT_RUNTIME) revalidateTag(tag, { expire: 0 });
  };
  // Also after saving a draft, since that's how unpublishing works
  const afterChange: CollectionAfterChangeHook = ({ doc }) => {
    revalidate();
    return doc;
  };
  const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
    revalidate();
    return doc;
  };
  return { afterChange: [afterChange], afterDelete: [afterDelete] };
}
