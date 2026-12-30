import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { paragraph, richText } from "../pageContents/richText";
import {
  findLocalizedFields,
  getByIdPath,
  getByPath,
  getMissingLocales,
  isFilledIn,
  toIdPath,
} from "./localizedFields";

const text = (name: string, localized = true): Field => ({
  name,
  type: "text",
  localized,
});

describe("findLocalizedFields", () => {
  it("finds them within rows, groups and tabs", () => {
    const fields: Field[] = [
      text("name", false),
      { type: "row", fields: [text("inRow")] },
      {
        type: "tabs",
        tabs: [
          { label: "One", fields: [text("inTab")] },
          {
            label: "Two",
            fields: [
              { name: "group", type: "group", fields: [text("inGroup")] },
            ],
          },
          { name: "named", fields: [text("inNamedTab")] },
        ],
      },
    ];
    const found = findLocalizedFields(fields);
    // The path is the one of the field with the tabs, in the state of Payload's form
    expect(found.map(({ path, tab }) => [path, tab])).toEqual([
      ["inRow", undefined],
      ["inTab", { path: "_index-2", index: 0 }],
      ["group.inGroup", { path: "_index-2", index: 1 }],
      ["named.inNamedTab", { path: "_index-2", index: 2 }],
    ]);
  });

  describe("within blocks and lists", () => {
    const fields: Field[] = [
      {
        name: "content",
        type: "blocks",
        blocks: [
          { slug: "text", fields: [text("text")] },
          {
            slug: "faq",
            fields: [
              {
                name: "items",
                type: "array",
                fields: [text("question"), text("note", false)],
              },
            ],
          },
        ],
      },
    ];
    const textBlock = { id: "a", blockType: "text" };
    const faqBlock = {
      id: "b",
      blockType: "faq",
      items: [{ id: "c" }, {}],
    };
    const find = (data?: unknown) =>
      findLocalizedFields(fields, data).map(({ path, idPath }) => [
        path,
        idPath,
      ]);

    it("finds the ones of every row", () => {
      expect(find({ content: [textBlock, faqBlock] })).toEqual([
        ["content.0.text", "content.a.text"],
        ["content.1.items.0.question", "content.b.items.c.question"],
        ["content.1.items.1.question", "content.b.items.new-1.question"],
      ]);
    });

    it("keeps their id path when they're moved", () => {
      expect(find({ content: [faqBlock, textBlock] })).toContainEqual([
        "content.1.text",
        "content.a.text",
      ]);
    });

    it("needs the data, and ignores unknown blocks", () => {
      expect(find()).toEqual([]);
      expect(find({ content: [{ id: "d", blockType: "old" }] })).toEqual([]);
    });
  });
});

it("gets values by their path", () => {
  expect(getByPath({ group: { text: "a" } }, "group.text")).toBe("a");
  expect(getByPath({ group: null }, "group.text")).toBeUndefined();
  expect(getByPath(undefined, "text")).toBeUndefined();
});

it("gets values of rows by their position or id", () => {
  const data = {
    rows: [
      { id: "1", text: "a" },
      { id: "64b7", text: "b" },
    ],
  };
  expect(getByPath(data, "rows.1.text")).toBe("b");
  expect(getByIdPath(data, "rows.64b7.text")).toBe("b");
  expect(getByIdPath(data, "rows.1.text")).toBe("a");
  expect(getByIdPath(data, "rows.removed.text")).toBeUndefined();
});

it("replaces positions of rows by their ids", () => {
  const ids: Record<string, string> = {
    "content.1": "b",
    "content.1.items.0": "c",
  };
  const getId = (path: string) => ids[path];
  expect(toIdPath("content.1.items.0.question", getId)).toBe(
    "content.b.items.c.question",
  );
  expect(toIdPath("content.2.text", getId)).toBe("content.new-2.text");
  expect(toIdPath("group.text", getId)).toBe("group.text");
});

it("doesn't see only spaces as a text", () => {
  expect(isFilledIn("a")).toBe(true);
  for (const value of ["", " \n", null, undefined, []])
    expect(isFilledIn(value)).toBe(false);
});

describe("getMissingLocales", () => {
  const getMissing = (...filledIn: string[]) =>
    getMissingLocales(["nl", "en"], (locale) => filledIn.includes(locale));

  it("needs a text in both languages, or in neither", () => {
    expect(getMissing("nl")).toEqual(["en"]);
    expect(getMissing("en")).toEqual(["nl"]);
    expect(getMissing("nl", "en")).toEqual([]);
    expect(getMissing()).toEqual([]);
  });
});
