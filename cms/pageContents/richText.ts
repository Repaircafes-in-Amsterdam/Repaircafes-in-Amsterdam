// Writes texts in the format of Payload's text editor, for the contents of the pages in this folder.
import type { CollectionWithPages } from "../pagePaths";
import type { TextBlock } from "../payload-types";

type RichText = TextBlock["text"];
type Node = RichText["root"]["children"][number];
/** Words, or something else in a sentence like a link */
type Inline = string | Node;

const BOLD = 1;
const ITALIC = 2;

const words = (text: string, format = 0): Node => ({
  type: "text",
  text,
  format,
  detail: 0,
  mode: "normal",
  style: "",
  version: 1,
});

const element = (
  type: string,
  children: Inline[],
  props: Record<string, unknown> = {},
): Node => ({
  type,
  children: children.map((child) =>
    typeof child === "string" ? words(child) : child,
  ),
  direction: null,
  format: "",
  indent: 0,
  version: 1,
  ...props,
});

export const bold = (text: string) => words(text, BOLD);
export const italic = (text: string) => words(text, ITALIC);
export const lineBreak: Node = { type: "linebreak", version: 1 };

export const link = (text: string, url: string) =>
  element("link", [text], {
    // Every link needs its own, but it only has to be the same every time
    id: `link-${url}`,
    fields: { linkType: "custom", url },
    version: 3,
  });

/** A link to something on our own website, which follows its slug and the language. */
export const linkTo = (
  text: string,
  relationTo: CollectionWithPages,
  value: number,
) =>
  element("link", [text], {
    id: `link-${relationTo}-${value}`,
    fields: { linkType: "internal", doc: { relationTo, value } },
    version: 3,
  });

/** The number of Repair Cafés, see cafeCount in cms/fields/localizedRichText.ts. */
export const cafeCount: Node = {
  type: "inlineBlock",
  fields: { id: "cafe-count", blockType: "cafeCount" },
  version: 1,
};

export const paragraph = (...children: Inline[]) =>
  element("paragraph", children, { textFormat: 0, textStyle: "" });

export const heading = (text: string) =>
  element("heading", [text], { tag: "h3" });

export const list = (...items: Inline[][]) =>
  element(
    "list",
    items.map((item, index) => element("listitem", item, { value: index + 1 })),
    { listType: "bullet", start: 1, tag: "ul" },
  );

export const richText = (...children: Node[]): RichText => ({
  root: element("root", children) as unknown as RichText["root"],
});
