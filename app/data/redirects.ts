import "server-only";
import { type CollectionWithPages, getPagePath } from "@/cms/pagePaths";
import { cached, getCms, hasDatabase } from "./database";

const findRedirects = cached("redirects", async () => {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: "redirects",
    depth: 0,
    // Only admins can see the redirects. Visitors only get the ones to something on the website,
    // see getMovedSlug.
    overrideAccess: true,
    pagination: false,
    select: { from: true, to: true },
  });
  return docs.map(({ from, to }) => ({
    from,
    collection: to.relationTo,
    id: typeof to.value === "object" ? to.value.id : to.value,
  }));
});

/**
 * The current slug of something that used to have another one.
 *
 * @param visible What's on the website of this collection. So a redirect never gives away the slug of
 * something that's hidden.
 */
export async function getMovedSlug(
  collection: CollectionWithPages,
  slug: string,
  visible: { id: number; slug: string }[],
): Promise<string | undefined> {
  if (!hasDatabase()) return;
  const from = getPagePath(collection, slug);
  const redirects = await findRedirects();
  const redirect = redirects.find((redirect) => redirect.from === from);
  if (redirect?.collection !== collection) return;
  return visible.find(({ id }) => id === redirect.id)?.slug;
}
