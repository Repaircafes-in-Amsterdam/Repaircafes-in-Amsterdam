import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { link, linkTo, paragraph, richText } from "../pageContents/richText";
import { convertLive, type GetLocalId } from "./convertLive";

const text = (name: string, localized = false): Field => ({
  name,
  type: "text",
  localized,
});

const fields: Field[] = [
  text("name"),
  text("info", true),
  { name: "times", type: "array", fields: [text("start")] },
  {
    name: "content",
    type: "blocks",
    blocks: [
      {
        slug: "text",
        fields: [{ name: "text", type: "richText", localized: true }],
      },
      {
        slug: "faq",
        fields: [
          { name: "items", type: "array", fields: [text("question", true)] },
        ],
      },
    ],
  },
];

const live = { id: 7, slug: "live-(slug)", name: "Name" };
const getNoId: GetLocalId = () => undefined;

const convertText = (value: unknown, getLocalId: GetLocalId) => {
  const { data, removedLinks } = convertLive(
    { ...live, content: [{ id: "a", blockType: "text", text: value }] },
    fields,
    getLocalId,
  );
  const getText = (locale: "nl" | "en") =>
    (data[locale].content as { text: unknown }[])[0].text;
  return { nl: getText("nl"), en: getText("en"), removedLinks };
};

describe("convertLive", () => {
  it("gives the texts of each language, and the rest in both", () => {
    const { data } = convertLive(
      { ...live, info: { nl: "Hallo", en: "Hello" } },
      fields,
      getNoId,
    );
    const shared = { name: "Name", slug: "live-(slug)", generateSlug: false };
    expect(data.nl).toEqual({ ...shared, info: "Hallo" });
    expect(data.en).toEqual({ ...shared, info: "Hello" });
  });

  it("leaves a missing translation empty, instead of using the other language", () => {
    const { data } = convertLive(
      { ...live, info: { nl: "Hallo" } },
      fields,
      getNoId,
    );
    expect(data.en.info).toBeNull();
  });

  it("leaves out what belongs to the other database", () => {
    const { data } = convertLive(
      { ...live, createdAt: "2026-12-28", updatedAt: "2026-12-28" },
      fields,
      getNoId,
    );
    for (const field of ["id", "createdAt", "updatedAt"])
      expect(data.nl).not.toHaveProperty(field);
  });

  it("gives rows new ids, the same in both languages", () => {
    const { data } = convertLive(
      {
        ...live,
        times: [{ id: "a", start: "10:00" }],
        content: [
          {
            id: "b",
            blockType: "faq",
            items: [
              { id: "c", question: { nl: "Een?", en: "One?" } },
              { id: "d", question: { nl: "Twee?", en: "Two?" } },
            ],
          },
        ],
      },
      fields,
      getNoId,
    );
    type Row = { id: string; items: { id: string; question: string }[] };
    const [nl, en] = [data.nl, data.en].map(({ times, content }) => {
      const [block] = content as Row[];
      return {
        questions: block.items.map(({ question }) => question),
        ids: [...(times as Row[]), block, ...block.items].map(({ id }) => id),
      };
    });
    expect(nl.questions).toEqual(["Een?", "Twee?"]);
    expect(en.questions).toEqual(["One?", "Two?"]);
    expect(en.ids).toEqual(nl.ids);
    expect(new Set(nl.ids).size).toBe(4);
    for (const id of nl.ids) expect(id).toMatch(/^[0-9a-f]{24}$/);
  });

  it("lets links refer to the documents in this database", () => {
    const getContent = (words: string, cafe: number, page: number) =>
      richText(
        paragraph(
          "See ",
          { ...linkTo(words, "cafes", cafe), id: "1" },
          { ...linkTo(words, "pages", page), id: "2" },
        ),
      );
    const result = convertText(
      { nl: getContent("hier", 1, 1), en: getContent("here", 1, 1) },
      (collection) => ({ cafes: 10, festivals: 20, pages: 30 })[collection],
    );
    expect(result).toEqual({
      nl: getContent("hier", 10, 30),
      en: getContent("here", 10, 30),
      removedLinks: [],
    });
  });

  it("only keeps the words of a link to something that isn't there", () => {
    const result = convertText(
      {
        nl: richText(paragraph("Zie ", linkTo("dit", "pages", 1), ".")),
        en: richText(paragraph("See ", linkTo("this", "pages", 1), ".")),
      },
      getNoId,
    );
    expect(result).toEqual({
      nl: richText(paragraph("Zie ", "dit", ".")),
      en: richText(paragraph("See ", "this", ".")),
      removedLinks: ["dit", "this"],
    });
  });

  it("leaves links to other websites alone", () => {
    const content = richText(paragraph(link("there", "https://example.org")));
    const result = convertText({ nl: content, en: content }, getNoId);
    expect(result).toEqual({ nl: content, en: content, removedLinks: [] });
  });
});
