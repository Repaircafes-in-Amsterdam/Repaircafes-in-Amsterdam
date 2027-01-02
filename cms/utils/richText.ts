import type {
  SerializedEditorState,
  SerializedLexicalNode,
} from "@payloadcms/richtext-lexical/lexical";

export type RichTextValue = SerializedEditorState;

type AnyNode = SerializedLexicalNode & {
  text?: string;
  children?: AnyNode[];
  fields?: {
    url?: string;
    doc?: { relationTo: string; value: unknown } | null;
  };
};

export const isRichText = (value: unknown): value is RichTextValue =>
  !!value && typeof value === "object" && "root" in value;

const getNodeText = ({ type, text, children }: AnyNode): string => {
  if (type === "linebreak") return " ";
  // Something between the words that's filled in by the website, like the number of Repair Cafés
  if (type === "inlineBlock") return "…";
  if (children)
    return children
      .map(getNodeText)
      .join(type === "root" || type === "list" ? " " : "");
  return text ?? "";
};

/** All words on one line, without formatting. */
export const getRichTextWords = (value: RichTextValue): string =>
  getNodeText(value.root as AnyNode)
    .replace(/\s+/g, " ")
    .trim();

/** Where the links in it go to, in order. */
export const getRichTextLinks = (value: RichTextValue): string[] => {
  const getLinks = ({ children = [], fields, type }: AnyNode): string[] => {
    const inside = children.flatMap(getLinks);
    if (type !== "link") return inside;
    const doc = fields?.doc;
    // Payload sometimes replaces the id by the whole document
    const target = doc?.value as { id?: unknown } | number | string | undefined;
    const id = typeof target === "object" ? target?.id : target;
    return [doc ? `${doc.relationTo}/${id}` : (fields?.url ?? ""), ...inside];
  };
  return getLinks(value.root as AnyNode);
};
