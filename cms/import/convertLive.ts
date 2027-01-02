// Turns what the public API of the live website returns into what can be saved in another database.
import { randomBytes } from "node:crypto";
import set from "lodash/set.js";
import type { Field } from "payload";
import type { CollectionWithPages } from "../pagePaths";
import { findLocalizedFields, getByPath } from "../utils/localizedFields";
import { isRichText } from "../utils/richText";

/** With locale=all, so translated fields are like { nl: "…", en: "…" } */
export type LiveDoc = { id: number; slug: string; [field: string]: unknown };

/** Finds the id something from the live website has in this database. Undefined when it isn't there. */
export type GetLocalId = (
  collection: CollectionWithPages,
  liveId: number,
) => number | undefined;

type Data = Record<string, unknown>;

type Node = {
  type: string;
  children?: Node[];
  fields?: {
    linkType?: string;
    doc?: { relationTo: CollectionWithPages; value: number } | null;
  };
  [property: string]: unknown;
};

const isObject = (value: unknown): value is Data =>
  typeof value === "object" && value !== null;

const getText = ({ text, children = [] }: Node): string =>
  typeof text === "string" ? text : children.map(getText).join("");

/** Gives rows, like opening times and blocks, other ids. Those have to be unique within a database. */
function withNewRowIds(value: unknown): unknown {
  // Has ids too, but those aren't of rows
  if (isRichText(value)) return value;
  if (Array.isArray(value))
    return value.map((row) => {
      const converted = withNewRowIds(row);
      return isObject(converted) && "id" in converted
        ? // Like the ones Payload makes
          { ...converted, id: randomBytes(12).toString("hex") }
        : converted;
    });
  if (!isObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([name, child]) => [name, withNewRowIds(child)]),
  );
}

/**
 * Lets the links refer to the documents in this database. When that one isn't there, for example because it
 * isn't public, only the words of the link are left.
 */
function convertLinks(
  node: Node,
  getLocalId: GetLocalId,
  onRemovedLink: (text: string) => void,
): Node[] {
  const children = node.children?.flatMap((child) =>
    convertLinks(child, getLocalId, onRemovedLink),
  );
  const converted = children ? { ...node, children } : node;
  if (node.type !== "link" || node.fields?.linkType !== "internal")
    return [converted];

  const { doc } = node.fields;
  const value = doc && getLocalId(doc.relationTo, doc.value);
  if (value)
    return [
      { ...converted, fields: { ...node.fields, doc: { ...doc, value } } },
    ];
  onRemovedLink(getText(node));
  return children ?? [];
}

/**
 * The data per language. Both have the same ids for their rows, so they end up in the same ones.
 *
 * @param fields The fields of its collection, for which ones are translated
 */
export function convertLive(
  { id: _id, createdAt: _created, updatedAt: _updated, ...doc }: LiveDoc,
  fields: Field[],
  getLocalId: GetLocalId,
) {
  const removedLinks = new Set<string>();
  const shared = withNewRowIds({
    ...doc,
    // Otherwise the slug is generated from the name
    generateSlug: false,
  }) as Data;
  const localizedFields = findLocalizedFields(fields, shared);

  const getData = (locale: "nl" | "en"): Data => {
    const data = structuredClone(shared);
    for (const { path } of localizedFields) {
      const texts = getByPath(shared, path) as Data | null | undefined;
      // Not undefined, Payload would leave it as it is
      const text = texts?.[locale] ?? null;
      const converted = isRichText(text)
        ? {
            ...text,
            root: convertLinks(
              text.root as unknown as Node,
              getLocalId,
              (words) => removedLinks.add(words),
            )[0],
          }
        : text;
      set(data, path, converted);
    }
    return data;
  };
  const data = { nl: getData("nl"), en: getData("en") };
  return { data, removedLinks: [...removedLinks] };
}
