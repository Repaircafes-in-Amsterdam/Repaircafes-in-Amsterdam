import { expect, it } from "vitest";
import {
  bold,
  cafeCount,
  heading,
  italic,
  lineBreak,
  link,
  linkTo,
  list,
  paragraph,
  richText,
} from "@/cms/pageContents/richText";
import { fromMarkdown, toMarkdown } from "./richText.mjs";

const markdown = `### Heading

Words, **bold** and *italic*.\\
See [a website](https://example.org/?a=1&copy=2) or [about us](pages:2).

- **One:** first
- {cafeCount} Repair Cafés`;

const text = richText(
  heading("Heading"),
  paragraph(
    "Words, ",
    bold("bold"),
    " and ",
    italic("italic"),
    ".",
    lineBreak,
    "See ",
    link("a website", "https://example.org/?a=1&copy=2"),
    " or ",
    linkTo("about us", "pages", 2),
    ".",
  ),
  list([bold("One:"), " first"], [cafeCount, " Repair Cafés"]),
);

it("writes the same as the pages that were imported", () => {
  expect(fromMarkdown(markdown)).toEqual(text);
  expect(toMarkdown(text)).toBe(markdown);
});

it.each([
  "1. one\n2. two",
  "\\- not a list",
  "2026\\. Not a list",
  "\\*not bold\\* \\[not a link\\] a\\_b 1 \\< 2 & 3 &amp; 4",
  "[a **bold** link](<https://example.org/a (b)>)",
  "***both***",
])("keeps %j the same", (markdown) => {
  expect(toMarkdown(fromMarkdown(markdown))).toBe(markdown);
});

it("keeps spaces outside of what's bold", () => {
  expect(toMarkdown(richText(paragraph(bold("One: "), "first")))).toBe(
    "**One:** first",
  );
});

it.each(["# Title", "![image](a.png)", "> quote", "- a\n  - b", "<b>a</b>"])(
  "refuses %j, which the CMS doesn't have",
  (markdown) => {
    expect(() => fromMarkdown(markdown)).toThrow();
  },
);

it("doesn't hide what Markdown can't show", () => {
  const [first] = text.root.children;
  const [words] = paragraph("a").children;
  for (const node of [
    { ...first, tag: "h2" },
    { ...first, indent: 1 },
    { ...first, format: "center" },
    { type: "upload", value: 1 },
    paragraph({ ...words, format: 8 }),
    paragraph({ ...words, style: "color: red" }),
    paragraph({ ...link("a", "https://example.org"), fields: {} }),
    paragraph(link("a", "pages:2")),
  ])
    expect(toMarkdown(richText(node)), JSON.stringify(node)).toBeUndefined();
});
