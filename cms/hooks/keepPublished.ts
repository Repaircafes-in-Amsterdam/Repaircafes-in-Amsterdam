import type { GlobalAfterChangeHook, GlobalBeforeOperationHook } from "payload";

const CONTEXT_KEY = "publishedBeforeRestoring";

const remember: GlobalBeforeOperationHook = async ({
  global,
  operation,
  req,
}) => {
  if (operation !== "restoreVersion") return;
  // What's not in the versions is what's on the website
  const published = await req.payload.db.findGlobal<{ _status?: string }>({
    slug: global.slug,
    locale: "all",
    req,
  });
  if (published._status === "published") req.context[CONTEXT_KEY] = published;
};

const putBack: GlobalAfterChangeHook = async ({ doc, global, req }) => {
  const published = req.context[CONTEXT_KEY] as
    Record<string, unknown> | undefined;
  delete req.context[CONTEXT_KEY];
  if (published && doc._status !== "published")
    await req.payload.db.updateGlobal({
      slug: global.slug,
      data: published,
      req,
    });
  return doc;
};

/**
 * Keeps a global on the website when an older version is restored as a draft. Payload replaces what's
 * published by that draft, which it doesn't do for collections.
 */
export const keepPublishedHooks = {
  beforeOperation: [remember],
  afterChange: [putBack],
};
