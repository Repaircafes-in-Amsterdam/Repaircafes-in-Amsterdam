import type {
  CollectionAfterChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeChangeHook,
} from "payload";

// Collections with their own pages on the website, and where those are
const PATHS = { cafes: "/cafe", festivals: "/festival" } as const;

type CollectionWithPages = keyof typeof PATHS;

export const collectionsWithPages = Object.keys(PATHS) as CollectionWithPages[];

/** The path of a page, without the language: /en/cafe/… uses the same redirect as /cafe/… */
export const getPagePath = (collection: CollectionWithPages, slug: string) =>
  `${PATHS[collection]}/${slug}`;

const getContextKey = (collection: string, id: number | string) =>
  `publishedSlug:${collection}:${id}`;

// Remembers the slug that's on the website before it's overwritten. The hooks get the latest draft as
// the original document, and that can already have the new slug.
const rememberPublishedSlug: CollectionBeforeChangeHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation !== "update" || data._status !== "published") return data;

  const published = await req.payload.findByID({
    collection: collection.slug as CollectionWithPages,
    id: originalDoc.id,
    depth: 0,
    draft: false,
    overrideAccess: true,
    req,
    select: { slug: true, _status: true },
  });
  if (published._status === "published")
    req.context[getContextKey(collection.slug, originalDoc.id)] =
      published.slug;
  return data;
};

// Redirects the old page to the document instead of to its new page. So older redirects keep working
// when the slug changes again.
const redirectOldSlug: CollectionAfterChangeHook = async ({
  collection,
  doc,
  req,
}) => {
  const contextKey = getContextKey(collection.slug, doc.id);
  const oldSlug = req.context[contextKey];
  delete req.context[contextKey];
  if (typeof oldSlug !== "string" || oldSlug === doc.slug) return doc;

  const relationTo = collection.slug as CollectionWithPages;
  const from = getPagePath(relationTo, oldSlug);
  // The new page can have a redirect, when it goes back to an earlier slug. And the old one when
  // another document used it before.
  await req.payload.delete({
    collection: "redirects",
    overrideAccess: true,
    req,
    where: { from: { in: [from, getPagePath(relationTo, doc.slug)] } },
  });
  await req.payload.create({
    collection: "redirects",
    data: { from, to: { relationTo, value: doc.id } },
    overrideAccess: true,
    req,
  });
  return doc;
};

const removeRedirects: CollectionBeforeDeleteHook = async ({
  collection,
  id,
  req,
}) => {
  await req.payload.delete({
    collection: "redirects",
    overrideAccess: true,
    req,
    where: {
      "to.value": { equals: id },
      "to.relationTo": { equals: collection.slug },
    },
  });
};

/** Redirects the old page when something is published with another slug. */
export const slugRedirectHooks = {
  beforeChange: [rememberPublishedSlug],
  afterChange: [redirectOldSlug],
  beforeDelete: [removeRedirects],
};
