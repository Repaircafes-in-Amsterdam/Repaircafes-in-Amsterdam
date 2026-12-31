// The rich text of the CMS as Markdown and back, so it can be read and written: paragraphs, ### headings,
// lists, **bold**, *italic* and links. A link to something in the CMS is [text](pages:2), with its id, and
// {cafeCount} is the number of Repair Cafés. See cms/fields/localizedRichText.ts for what it can have.
import { marked } from "marked";

const BOLD = 1;
const ITALIC = 2;
const CAFE_COUNT = "{cafeCount}";
const INTERNAL_LINK = /^(cafes|festivals|pages):(\d+)$/;

export const isRichText = (value) =>
  !!value && typeof value === "object" && "root" in value;

/** Something Markdown can't show, or that isn't available in the CMS */
class Unsupported extends Error {}

// The website doesn't use these
const INVISIBLE = [
  ...["type", "children", "id", "version", "direction"],
  ...["detail", "mode", "textFormat", "textStyle"],
];

/** Refuses anything that wouldn't be visible in the Markdown */
function checkRest(rest) {
  for (const [name, value] of Object.entries(rest))
    if (value && !INVISIBLE.includes(name)) throw new Unsupported(name);
}

const escape = (text) => text.replace(/[\\*_[\]`<]/g, "\\$&");

function wordsToMarkdown({ text, format, ...rest }) {
  checkRest(rest);
  if (format > (BOLD | ITALIC)) throw new Unsupported("format");
  // Markdown doesn't allow spaces at the inside of **
  const [, before, words, after] = /^(\s*)(.*?)(\s*)$/s.exec(text);
  const mark = words
    ? (format & BOLD ? "**" : "") + (format & ITALIC ? "*" : "")
    : "";
  return before + mark + escape(words) + mark + after;
}

function linkToMarkdown({ fields, ...node }) {
  checkRest(node);
  const { linkType, url, doc, id, ...rest } = fields;
  checkRest(rest);
  const target =
    linkType === "internal" ? `${doc?.relationTo}:${doc?.value}` : url;
  if (!target || /[<>\n]/.test(target)) throw new Unsupported("link");
  if (linkType !== "internal" && INTERNAL_LINK.test(target))
    throw new Unsupported("link");
  const address = /[\s()\\]/.test(target) ? `<${target}>` : target;
  return `[${inlineToMarkdown(node)}](${address})`;
}

const inlineToMarkdown = ({ children }) =>
  children
    .map((node) => {
      switch (node.type) {
        case "text":
          return wordsToMarkdown(node);
        case "linebreak":
          return "\\\n";
        // Payload makes an autolink of an address in a text
        case "link":
        case "autolink":
          return linkToMarkdown(node);
        case "inlineBlock":
          if (node.fields.blockType === "cafeCount") return CAFE_COUNT;
      }
      throw new Unsupported(node.type);
    })
    .join("");

function blockToMarkdown({ tag, listType, start, ...node }) {
  checkRest(node);
  switch (node.type) {
    case "paragraph":
      // Otherwise it would be a list or heading
      return inlineToMarkdown(node).replace(/^(\d*)([-+#>.)])(?=\s)/, "$1\\$2");
    case "heading":
      if (tag === "h3") return `### ${inlineToMarkdown(node)}`;
      break;
    case "list":
      if (listType !== "bullet" && listType !== "number") break;
      return node.children
        .map(({ value, ...item }, index) => {
          checkRest(item);
          const bullet =
            listType === "number" ? `${(start ?? 1) + index}.` : "-";
          return `${bullet} ${inlineToMarkdown(item)}`;
        })
        .join("\n");
  }
  throw new Unsupported(node.type);
}

/** Undefined when it has something Markdown can't show, so that never goes unnoticed. */
export function toMarkdown({ root }) {
  try {
    checkRest(root);
    return root.children.map(blockToMarkdown).join("\n\n");
  } catch (error) {
    if (error instanceof Unsupported) return undefined;
    throw error;
  }
}

// The same as in cms/pageContents/richText.ts, which this can't import
const element = (type, children, props) => ({
  type,
  children,
  direction: null,
  format: "",
  indent: 0,
  version: 1,
  ...props,
});

const words = (text, format) => ({
  type: "text",
  text,
  format,
  detail: 0,
  mode: "normal",
  style: "",
  version: 1,
});

const cafeCount = {
  type: "inlineBlock",
  fields: { id: "cafe-count", blockType: "cafeCount" },
  version: 1,
};

function toLink({ href, tokens }, format) {
  const [, relationTo, id] = INTERNAL_LINK.exec(href) ?? [];
  return element("link", toInline(tokens, format), {
    // The same every time, so the code for approval stays the same
    id: `link-${href.replace(INTERNAL_LINK, "$1-$2")}`,
    fields: relationTo
      ? { linkType: "internal", doc: { relationTo, value: Number(id) } }
      : { linkType: "custom", url: href },
    version: 3,
  });
}

function toInline(tokens, format = 0) {
  return tokens.flatMap((token) => {
    switch (token.type) {
      case "text":
        return token.text
          .replace(/\s*\n\s*/g, " ")
          .split(CAFE_COUNT)
          .flatMap((text, index) => [
            ...(index ? [cafeCount] : []),
            ...(text ? [words(text, format)] : []),
          ]);
      case "escape":
        return [words(token.text, format)];
      case "strong":
        return toInline(token.tokens, format | BOLD);
      case "em":
        return toInline(token.tokens, format | ITALIC);
      case "br":
        return [{ type: "linebreak", version: 1 }];
      case "link":
        return [toLink(token, format)];
    }
    throw new Error(`Not possible in a text of the CMS: ${token.raw}`);
  });
}

/** Words that are next to each other with the same formatting are one, like in the editor */
const joinWords = (nodes) =>
  nodes.reduce((joined, node) => {
    const last = joined.at(-1);
    if (node.type === "text" && last?.type === "text")
      if (node.format === last.format)
        return [
          ...joined.slice(0, -1),
          { ...last, text: last.text + node.text },
        ];
    return [
      ...joined,
      node.children ? { ...node, children: joinWords(node.children) } : node,
    ];
  }, []);

function toBlock(token) {
  const inline = (type, tokens, props) =>
    element(type, joinWords(toInline(tokens)), props);
  switch (token.type) {
    case "space":
      return [];
    case "paragraph":
      return [
        inline("paragraph", token.tokens, { textFormat: 0, textStyle: "" }),
      ];
    case "heading":
      if (token.depth !== 3) break;
      return [inline("heading", token.tokens, { tag: "h3" })];
    case "list":
      return [
        element(
          "list",
          token.items.map(({ tokens, raw }, index) => {
            const [content = { tokens: [] }, ...others] = tokens;
            if (others.some(({ type }) => type !== "space"))
              throw new Error(
                `An item of a list can only have one paragraph: ${raw}`,
              );
            return inline("listitem", content.tokens ?? [content], {
              value: (token.start || 1) + index,
            });
          }),
          token.ordered
            ? { listType: "number", start: token.start, tag: "ol" }
            : { listType: "bullet", start: 1, tag: "ul" },
        ),
      ];
  }
  throw new Error(`Not possible in a text of the CMS: ${token.raw}`);
}

/** Refuses what the CMS doesn't have, like images and other headings. */
export const fromMarkdown = (markdown) => ({
  root: element(
    "root",
    marked.lexer(markdown, { gfm: false }).flatMap(toBlock),
  ),
});
