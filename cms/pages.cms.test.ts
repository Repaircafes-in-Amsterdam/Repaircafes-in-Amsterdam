// Checks the content pages, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { revalidateTag } from "next/cache";
import {
  createLocalReq,
  getPayload,
  type Payload,
  type TypedUser,
  type ValidationError,
} from "payload";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { getPage, getPages } from "@/app/data/pages";
import { getMovedSlug } from "@/app/data/redirects";
import { addPages } from "./import/addPages";
import { pageContents } from "./pageContents";
import { link, paragraph, richText } from "./pageContents/richText";
import type { FaqBlock, Page } from "./payload-types";

// The cache only works within Next.js
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: (getData: unknown) => getData,
}));
vi.mock("next/headers", () => ({
  draftMode: async () => ({ isEnabled: false }),
}));

type Locale = "nl" | "en";
type Block = Page["content"][number];

let payload: Payload;

const words = (text: string) => richText(paragraph(text));

const getContent = (locale: Locale): Block[] => [
  { blockType: "text", text: words(`Text ${locale}`) },
  {
    blockType: "faq",
    items: [
      { question: `One ${locale}?`, answer: words(`Answer 1 ${locale}`) },
      { question: `Two ${locale}?`, answer: words(`Answer 2 ${locale}`) },
    ],
  },
  { blockType: "contact", heading: `Mail ${locale}`, email: "a@example.org" },
];

/** A draft with only Dutch */
const createDraft = (data: Partial<Page> = {}) =>
  payload.create({
    collection: "pages",
    locale: "nl",
    draft: true,
    overrideAccess: true,
    data: {
      title: "Title nl",
      description: "Description nl",
      slug: "one",
      generateSlug: false,
      content: getContent("nl"),
      ...data,
      _status: "draft",
    },
  });

/** The texts in English, in the blocks that are already there */
const translate = (content: Block[]): Block[] => {
  const english = getContent("en");
  return content.map((block) => {
    const other = english.find(
      ({ blockType }) => blockType === block.blockType,
    )!;
    if (block.blockType !== "faq" || other.blockType !== "faq")
      return { ...other, id: block.id } as Block;
    const items = block.items.map(({ id }, index) => ({
      ...other.items[index],
      id,
    }));
    return { ...other, id: block.id, items };
  });
};

const update = (id: number, locale: Locale, data: Partial<Page>) =>
  payload.update({
    collection: "pages",
    id,
    locale,
    draft: data._status === "draft",
    overrideAccess: true,
    data: { _status: "published", ...data },
  });

const createPage = async (data: Partial<Page> = {}) => {
  const { id, content } = await createDraft(data);
  return update(id, "en", {
    title: "Title en",
    description: "Description en",
    content: translate(content),
  });
};

const getErrors = async (saving: Promise<unknown>) => {
  const error = await saving.then(
    () => undefined,
    (reason: ValidationError) => reason,
  );
  return error?.data.errors.map(({ label }) => label);
};

const as = (role: "admin" | "community-manager" | "assistant" | "organiser") =>
  ({ id: 1, collection: "users", role }) as unknown as TypedUser;

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
}, 60_000);

beforeEach(async () => {
  for (const collection of ["redirects", "pages"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
  vi.mocked(revalidateTag).mockClear();
});

afterEach(() => vi.unstubAllEnvs());

afterAll(() => payload?.destroy());

describe("publishing", () => {
  const FAQ = "Veelgestelde vragen 2 → ";
  const MISSING = "Engelse vertaling ontbreekt";

  it("needs all texts in both languages, also within blocks", async () => {
    const { id, content } = await createDraft();
    expect(await getErrors(update(id, "nl", {}))).toEqual([
      `Titel → ${MISSING}`,
      `Beschrijving → ${MISSING}`,
      `Tekst 1 → Tekst → ${MISSING}`,
      `${FAQ}Vraag 1 → Vraag → ${MISSING}`,
      `${FAQ}Vraag 1 → Antwoord → ${MISSING}`,
      `${FAQ}Vraag 2 → Vraag → ${MISSING}`,
      `${FAQ}Vraag 2 → Antwoord → ${MISSING}`,
      `Contact 3 → Kopje → ${MISSING}`,
    ]);
    const english = {
      title: "Title",
      description: "Description",
      content: translate(content),
    };
    expect(await getErrors(update(id, "en", english))).toBeUndefined();
  });

  it("sees a rich text without words as missing", async () => {
    const { id, content } = await createDraft();
    const english = translate(content);
    const [text, ...others] = english;
    await update(id, "en", {
      title: "Title",
      description: "Description",
      content: [{ ...text, text: words(" ") } as Block, ...others],
      _status: "draft",
    });
    expect(await getErrors(update(id, "nl", {}))).toEqual([
      `Tekst 1 → Tekst → ${MISSING}`,
    ]);
  });

  it("refuses a required text without words in both languages", async () => {
    const { id, content } = await createPage();
    const withText = (block: Block) => [block, ...content.slice(1)];
    const empty = { ...content[0], text: words(" ") } as Block;
    await update(id, "en", {
      content: [empty, ...translate(content).slice(1)],
      _status: "draft",
    });
    expect(
      await getErrors(update(id, "nl", { content: withText(empty) })),
    ).toHaveLength(1);
  });

  it("accepts any id of a block", async () => {
    const [text] = getContent("nl");
    const { id } = await createDraft({ content: [{ ...text, id: "1" }] });
    const english = {
      title: "Title",
      description: "Description",
      content: [{ ...getContent("en")[0], id: "1" }],
    };
    expect(await getErrors(update(id, "en", english))).toBeUndefined();
  });

  it("finds the translation of blocks and questions that were moved", async () => {
    const { id } = await createPage();
    const { content } = await payload.findByID({
      collection: "pages",
      id,
      locale: "nl",
      overrideAccess: true,
    });
    const faq = content[1] as FaqBlock;
    const moved = { ...faq, items: faq.items.toReversed() };
    const reordered = [moved, content[0], content[2]];
    expect(
      await getErrors(update(id, "nl", { content: reordered })),
    ).toBeUndefined();
    const page = await getPage("one", "en");
    expect((page!.content[0] as FaqBlock).items[0].question).toBe("Two en?");

    // Only the new question has no translation, wherever it is
    const added = {
      ...moved,
      items: [{ question: "New?", answer: words("New") }, ...moved.items],
    };
    expect(
      await getErrors(
        update(id, "nl", { content: [added, content[0], content[2]] }),
      ),
    ).toEqual([
      `Veelgestelde vragen 1 → Vraag 1 → Vraag → ${MISSING}`,
      `Veelgestelde vragen 1 → Vraag 1 → Antwoord → ${MISSING}`,
    ]);
  });
});

describe("the texts in all languages", () => {
  const find = (id: number, user?: TypedUser) =>
    payload.findByID({
      collection: "pages",
      id,
      draft: true,
      overrideAccess: false,
      user,
    });

  it("are there by the id of a block, only for managers", async () => {
    const { id, content } = await createPage();
    const faq = content[1] as FaqBlock;
    const { translations } = await find(id, as("community-manager"));
    expect(
      translations?.[`content.${faq.id}.items.${faq.items[1].id}.question`],
    ).toEqual({
      nl: "Two nl?",
      en: "Two en?",
      published: { nl: "Two nl?", en: "Two en?" },
    });
    expect(await find(id)).not.toHaveProperty("translations");
  });
});

describe("a draft", () => {
  it("can be incomplete, but what's in a block has to be right", async () => {
    const blocks = [
      { blockType: "video", link: "https://example.com" },
      { blockType: "contact", email: "example" },
      { blockType: "video" },
    ] as Block[];
    const errors = await getErrors(createDraft({ content: blocks }));
    expect(errors).toHaveLength(2);
    expect(errors?.[0]).toMatch(/^Video 1 → Link naar YouTube → /);
    expect(errors?.[1]).toMatch(/^Contact 2 → E-mailadres → /);
    expect(
      await getErrors(createDraft({ content: [blocks[2]] })),
    ).toBeUndefined();
  });
});

it("refuses unsafe links in a text", async () => {
  const { id, content } = await createPage();
  const [text, ...others] = content;
  const getErrorsOfLink = (url: string) =>
    getErrors(
      update(id, "nl", {
        content: [
          { ...text, text: richText(paragraph(link("a", url))) } as Block,
          ...others,
        ],
      }),
    );
  expect(await getErrorsOfLink("javascript:alert(1)")).toContain(
    "Inhoud > Blok 1 (Tekst) > Tekst > Link",
  );
  expect(await getErrorsOfLink("/map")).toBeUndefined();
  expect(await getErrorsOfLink("mailto:a@example.org")).toBeUndefined();
});

describe("a slug", () => {
  it("can't be one the website already uses, also when it's generated", async () => {
    expect(await getErrors(createDraft({ slug: "map" }))).toEqual([
      "Slug → De website heeft al een andere pagina op /map",
    ]);
    expect(
      await getErrors(
        createDraft({ title: "Events", slug: "", generateSlug: true }),
      ),
    ).toEqual(["Slug → De website heeft al een andere pagina op /events"]);
  });

  it("is generated from the title", async () => {
    const { slug } = await createDraft({
      title: "Over ons & jou",
      slug: "",
      generateSlug: true,
    });
    expect(slug).toMatch(/^over-ons-(en|and)-jou$/);
  });

  it("can only be changed by admins", async () => {
    const { id } = await createPage();
    const change = (role: Parameters<typeof as>[0], slug: string) =>
      payload.update({
        collection: "pages",
        id,
        overrideAccess: false,
        user: as(role),
        data: { slug, _status: "published" },
      });
    expect((await change("community-manager", "two")).slug).toBe("one");
    expect((await change("admin", "two")).slug).toBe("two");
  });
});

describe("community managers", () => {
  const manager = as("community-manager");

  it("can't change the slug by generating it again", async () => {
    const { id } = await createPage();
    const page = await payload.update({
      collection: "pages",
      id,
      overrideAccess: false,
      user: manager,
      data: { title: "Changed", generateSlug: true, _status: "published" },
    });
    expect(page).toMatchObject({ title: "Changed", slug: "one" });
  });

  it("can restore a version, which keeps the current slug", async () => {
    const { id } = await createPage();
    await update(id, "nl", { title: "Changed", slug: "two" });
    const { docs } = await payload.findVersions({
      collection: "pages",
      overrideAccess: true,
      where: {
        parent: { equals: id },
        "version.slug": { equals: "one" },
        "version._status": { equals: "published" },
      },
    });
    const restore = (user: TypedUser) =>
      payload.restoreVersion({
        collection: "pages",
        id: docs[0].id,
        overrideAccess: false,
        user,
      });
    expect(await restore(manager)).toMatchObject({
      title: "Title nl",
      slug: "two",
    });
    expect((await restore(as("admin"))).slug).toBe("one");
  });
});

it("doesn't leave a half page when the import fails", async () => {
  const update = vi.spyOn(payload, "update").mockRejectedValueOnce(new Error());
  await expect(addPages(payload)).rejects.toThrow();
  update.mockRestore();
  expect(await addPages(payload)).toEqual([]);
  expect(await getPages("en")).toHaveLength(pageContents.length);
  expect(await addPages(payload)).toHaveLength(pageContents.length);
});

it("can't be changed or added by organisers, and they don't see drafts", async () => {
  const { id } = await createPage();
  await update(id, "nl", { title: "Edit", _status: "draft" });
  const access = { overrideAccess: false, user: as("organiser") } as const;
  const collection = "pages";
  const data = { title: "Mine", _status: "draft" } as Partial<Page>;
  await expect(
    payload.update({ collection, id, draft: true, data, ...access }),
  ).rejects.toThrow();
  await expect(
    payload.create({ collection, draft: true, data: data as Page, ...access }),
  ).rejects.toThrow();
  await expect(
    payload.findByID({ collection, id, draft: true, ...access }),
  ).rejects.toThrow();
  const page = await payload.findByID({ collection, id, ...access });
  expect(page.title).toBe("Title nl");
  expect(page).not.toHaveProperty("translations");
});

it("goes back to the published version in both languages", async () => {
  const { id } = await createPage();
  await update(id, "nl", { title: "Edit nl", _status: "draft" });
  await update(id, "en", { title: "Edit en", _status: "draft" });
  const { endpoints } = payload.collections.pages.config;
  const revert = (endpoints || []).find(({ path }) => path.includes("revert"))!;
  const req = await createLocalReq({ user: as("community-manager") }, payload);
  req.routeParams = { id: String(id) };
  expect((await revert.handler(req)).status).toBe(200);
  const { title, content } = await payload.findByID({
    collection: "pages",
    id,
    draft: true,
    locale: "all",
    overrideAccess: true,
  });
  expect(title).toEqual({ nl: "Title nl", en: "Title en" });
  expect(content).toHaveLength(3);
});

it("can only be deleted by admins", async () => {
  const { id } = await createPage();
  const remove = (user?: TypedUser) =>
    payload.delete({ collection: "pages", id, overrideAccess: false, user });
  for (const user of [as("community-manager"), as("assistant"), undefined])
    await expect(remove(user)).rejects.toThrow();
  await expect(remove(as("admin"))).resolves.toBeTruthy();
});

describe("the website", () => {
  it("never shows a draft", async () => {
    const { id } = await createPage();
    await createDraft({ slug: "draft" });
    await update(id, "nl", { title: "Edit", _status: "draft" });
    expect((await getPages("nl")).map(({ slug }) => slug)).toEqual(["one"]);
    expect((await getPage("one", "nl"))?.title).toBe("Title nl");
    expect(await getPage("draft", "nl")).toBeUndefined();

    // Also not through the API
    const { docs } = await payload.find({
      collection: "pages",
      draft: true,
      overrideAccess: false,
    });
    expect(JSON.stringify(docs)).not.toMatch(/Edit|"draft"/);
  });

  it("has the texts of the requested language", async () => {
    await createPage();
    expect(await getPage("one", "en")).toMatchObject({
      title: "Title en",
      content: getContent("en"),
    });
    expect(await getPage("one", "nl")).toMatchObject({
      title: "Title nl",
      content: getContent("nl"),
    });
  });

  it("redirects older slugs", async () => {
    const { id } = await createPage();
    await update(id, "nl", { slug: "two" });
    expect(await getMovedSlug("pages", "one", await getPages("nl"))).toBe(
      "two",
    );
  });

  it("refreshes after a change visitors can see", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const { id } = await createPage();
    expect(revalidateTag).toHaveBeenCalledWith("pages", { expire: 0 });
    vi.mocked(revalidateTag).mockClear();
    await update(id, "nl", { title: "Edit", _status: "draft" });
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
