// The states a Repair Café or festival of the demo can have. To add one, add a function that brings a
// document from a complete draft to that state.
import type { Payload } from "payload";
import type { CollectionWithPages } from "../pagePaths";

type Data = Record<string, unknown>;

type Document = {
  payload: Payload;
  collection: CollectionWithPages;
  id: number;
  /** What changes after publishing, per language */
  changes: { nl: Data; en: Data };
};

const save = (
  { payload, collection, id }: Document,
  locale: "nl" | "en",
  data: Data,
) =>
  payload.update({
    collection,
    id,
    locale,
    data,
    draft: data._status !== "published",
    overrideAccess: true,
  });

const publish = (document: Document) =>
  save(document, "nl", { _status: "published" });

export const states = {
  published: publish,
  draft: async () => {},
  /** Published, with newer changes that visitors don't see yet */
  changed: async (document: Document) => {
    await publish(document);
    for (const locale of ["nl", "en"] as const)
      await save(document, locale, {
        ...document.changes[locale],
        _status: "draft",
      });
  },
} satisfies Record<string, (document: Document) => Promise<unknown>>;

export type DemoState = keyof typeof states;
