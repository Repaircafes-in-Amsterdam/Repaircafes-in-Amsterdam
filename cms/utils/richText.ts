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

type Link = { words: string; target: string };

/** The links in it, in order: which words have one, and where it goes to. */
export const getRichTextLinks = (value: RichTextValue): Link[] => {
  const getLinks = (node: AnyNode): Link[] => {
    const { children = [], fields, type } = node;
    if (type !== "link") return children.flatMap(getLinks);
    const doc = fields?.doc;
    // Payload sometimes replaces the id by the whole document
    const linked = doc?.value as { id?: unknown } | number | string | undefined;
    const id = typeof linked === "object" ? linked?.id : linked;
    const target = doc ? `${doc.relationTo}/${id}` : (fields?.url ?? "");
    return [{ words: getNodeText(node), target }];
  };
  return getLinks(value.root as AnyNode);
};
