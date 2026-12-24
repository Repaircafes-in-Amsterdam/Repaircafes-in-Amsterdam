// Collections with their own pages on the website, and where those are
const PATHS = { cafes: "/cafe", festivals: "/festival" } as const;

export type CollectionWithPages = keyof typeof PATHS;

export const collectionsWithPages = Object.keys(PATHS) as CollectionWithPages[];

/** The path of a page, without the language: /en/cafe/… uses the same redirect as /cafe/… */
export const getPagePath = (collection: CollectionWithPages, slug: string) =>
  `${PATHS[collection]}/${slug}`;
