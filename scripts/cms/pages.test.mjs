import { describe, expect, it } from "vitest";
import { paragraph, richText } from "@/cms/pageContents/richText";
import { describeRows, fromReadable, toReadable } from "./pages.mjs";

const words = (...texts) => richText(...texts.map((text) => paragraph(text)));

const content = [
  { id: "a", blockName: null, blockType: "text", text: words("1", "2", "3") },
  {
    id: "b",
    blockType: "faq",
    items: [
      { id: "c", question: "One?", answer: words("Answer 1") },
      { id: "d", question: "Two?", answer: words("Answer 2") },
    ],
  },
];

/** What's shown after changing what the assistant gets */
const change = (edit) => {
  const readable = toReadable(content);
  edit(readable);
  return describeRows(fromReadable(readable, content), content, "content");
};

describe("reading and saving", () => {
  it("doesn't change anything by itself", () => {
    const readable = toReadable(content);
    expect(readable[0].text).toEqual({ markdown: "1\n\n2\n\n3" });
    expect(fromReadable(readable, content)).toEqual(content);
  });

  it("keeps a text exactly as it is, also when it's moved", () => {
    const own = structuredClone(content);
    // Markdown doesn't show this
    own[1].items[1].answer.root.direction = "ltr";
    const readable = toReadable(own);
    readable[1].items.reverse();
    expect(fromReadable(readable, own)[1].items[0]).toEqual(own[1].items[1]);
  });
});

describe("showing what changes", () => {
  it("only has the new question", () => {
    const changes = change(([, faq]) =>
      faq.items.splice(1, 0, {
        question: "New?",
        answer: { markdown: "See [this](https://example.org)" },
      }),
    );
    expect(changes).toEqual([
      `content.2 (faq).items.2 (New?): new, in both languages
  question:
    New?
  answer:
    See [this](https://example.org)`,
    ]);
  });

  it("only has the paragraphs that change", () => {
    expect(change(([text]) => (text.text.markdown = "1\n\nx\n\n3"))).toEqual([
      `content.1 (text).text
  old:
    (…)
    2
    (…)
  new:
    (…)
    x
    (…)`,
    ]);
  });

  it("says what's removed or moved", () => {
    const [removed, ...others] = change(([, faq]) => faq.items.shift());
    expect(removed).toContain("items.1 (One?): removed, in both languages");
    expect(removed).toContain("Answer 1");
    expect(others).toEqual([]);

    const [moved] = change(([, faq]) => faq.items.reverse());
    expect(moved).toContain("1. One?\n    2. Two?\n  new:\n    1. Two?");
  });

  it("shows a difference that isn't visible in the text", () => {
    const other = structuredClone(content);
    other[0].text.root.direction = "rtl";
    const [difference] = describeRows(other, content, "content");
    expect(difference).toContain("rtl");
  });

  it("shows a missing translation", () => {
    const old = [{ id: "c" }];
    const [difference] = describeRows(
      [{ id: "c", question: "One?" }],
      old,
      "items",
    );
    expect(difference).toContain("old:\n    (nothing)\n  new:\n    One?");
  });
});

it("refuses what would go wrong without a warning", () => {
  expect(() => change(([, faq]) => delete faq.items[0].answer)).toThrow(
    "Left out: content.2 (faq).items.1 (One?).answer",
  );
  expect(() => change(([, faq]) => (faq.items[0].id = "d"))).toThrow("twice");
});
