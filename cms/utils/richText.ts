import type {
  SerializedEditorState,
  SerializedLexicalNode,
} from "@payloadcms/richtext-lexical/lexical";

export type RichTextValue = SerializedEditorState;

type AnyNode = SerializedLexicalNode & {
  text?: string;
  children?: AnyNode[];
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
