import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import {
  findLocalizedFields,
  getByPath,
  getMissingLocales,
  isFilledIn,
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
});

it("gets values by their path", () => {
  expect(getByPath({ group: { text: "a" } }, "group.text")).toBe("a");
  expect(getByPath({ group: null }, "group.text")).toBeUndefined();
  expect(getByPath(undefined, "text")).toBeUndefined();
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
