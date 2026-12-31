// Checks the menu, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { revalidateTag } from "next/cache";
import {
  createLocalReq,
  getPayload,
  handleEndpoints,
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
import { getMenu } from "@/app/data/menu";
import { MAX_LINKS, MAX_ON_PHONES } from "./globals/Menu";
import { addMenu } from "./import/addMenu";
import { addPages } from "./import/addPages";
import type { Menu } from "./payload-types";

// The cache only works within Next.js
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: (getData: unknown) => getData,
}));
vi.mock("next/headers", () => ({
  draftMode: async () => ({ isEnabled: false }),
}));

type Locale = "nl" | "en";
type Link = Menu["links"][number];

const slug = "menu";
const MISSING = "Engelse vertaling ontbreekt";

let payload: Payload;

const update = (
  locale: Locale,
  links: Partial<Link>[] | undefined,
  _status: Menu["_status"] = "published",
) =>
  payload.updateGlobal({
    slug,
    locale,
    draft: _status === "draft",
    depth: 0,
    overrideAccess: true,
    data: { ...(links && { links }), _status },
  });

const find = (locale: Locale = "nl", draft = true) =>
  payload.findGlobal({
    slug,
    locale,
    draft,
    depth: 0,
    overrideAccess: true,
  });

const getTexts = async (locale: Locale = "nl") =>
  (await getMenu(locale)).map(({ text }) => text);

/** The current links, with another text for the first one */
const rename = (links: Link[], text: string) => [
  { ...links[0], text },
  ...links.slice(1),
];

const getErrors = async (saving: Promise<unknown>) => {
  const error = await saving.then(
    () => undefined,
    (reason: ValidationError) => reason,
  );
  return error?.data.errors.map(({ label, message }) => label ?? message);
};

const as = (role: "admin" | "community-manager" | "assistant" | "organiser") =>
  ({ id: 1, collection: "users", role }) as unknown as TypedUser;

const others = [
  as("community-manager"),
  as("assistant"),
  as("organiser"),
  undefined,
];

const getPageId = async (pageSlug: string) => {
  const { docs } = await payload.find({
    collection: "pages",
    overrideAccess: true,
    where: { slug: { equals: pageSlug } },
  });
  return docs[0].id;
};

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
}, 60_000);

beforeEach(async () => {
  await payload.delete({
    collection: "pages",
    overrideAccess: true,
    where: {},
  });
  // There's no operation to delete a global
  const { pool } = payload.db as unknown as {
    pool: { query: (statement: string) => Promise<unknown> };
  };
  await pool.query('TRUNCATE "menu", "_menu_v" CASCADE');
  await addPages(payload);
});

afterEach(() => vi.unstubAllEnvs());

afterAll(() => payload?.destroy());

describe("the import", () => {
  it("adds the menu once, in both languages", async () => {
    expect(await getMenu("nl")).toEqual([]);
    expect(await addMenu(payload)).toBe(true);
    const menu = await getMenu("en");
    expect(
      menu.map(({ text, href, onPhones }) => [text, href, onPhones]),
    ).toEqual([
      ["Agenda", "/", true],
      ["Map", "/map", true],
      ["About Repair Cafés", "/repaircafes", false],
      ["About us", "/about", false],
    ]);
    expect(await getTexts("nl")).toContain("Over ons");

    const { links } = await find();
    await update("nl", rename(links, "Edit"), "draft");
    expect(await addMenu(payload)).toBe(false);
    expect((await find()).links[0].text).toBe("Edit");
  });

  it("needs the pages", async () => {
    await payload.delete({
      collection: "pages",
      overrideAccess: true,
      where: {},
    });
    await expect(addMenu(payload)).rejects.toThrow("import-pages");
  });
});

describe("the website", () => {
  beforeEach(() => addMenu(payload));

  it("never shows a draft", async () => {
    const { links } = await find();
    await update("nl", rename(links, "Edit"), "draft");
    expect((await find()).links[0].text).toBe("Edit");
    expect(await getTexts()).toEqual([
      "Agenda",
      "Kaart",
      "Over Repair Cafés",
      "Over ons",
    ]);
  });

  it("shows nothing after unpublishing", async () => {
    await update("nl", undefined, "draft");
    expect(await getTexts()).toHaveLength(4);
    await payload.updateGlobal({
      slug,
      overrideAccess: true,
      data: { _status: "draft" },
    });
    expect(await getTexts()).toEqual([]);
  });

  it("leaves out pages that aren't published or were deleted", async () => {
    await payload.update({
      collection: "pages",
      id: await getPageId("about"),
      overrideAccess: true,
      data: { _status: "draft" },
    });
    expect(await getTexts()).toEqual(["Agenda", "Kaart", "Over Repair Cafés"]);
    await payload.delete({
      collection: "pages",
      id: await getPageId("repaircafes"),
      overrideAccess: true,
    });
    expect(await getTexts()).toEqual(["Agenda", "Kaart"]);
  });

  it("follows the slug of a page", async () => {
    await payload.update({
      collection: "pages",
      id: await getPageId("about"),
      overrideAccess: true,
      data: { slug: "over", _status: "published" },
    });
    expect((await getMenu("nl"))[3].href).toBe("/over");
  });

  it("keeps the published menu when a draft is restored", async () => {
    const { links } = await find();
    await update("nl", rename(links, "Edit"), "draft");
    const { docs } = await payload.findGlobalVersions({
      slug,
      overrideAccess: true,
      sort: "-createdAt",
    });
    await update("nl", links, "draft");
    await payload.restoreGlobalVersion({
      slug,
      id: docs[0].id as unknown as string,
      overrideAccess: true,
    });
    expect((await find()).links[0].text).toBe("Edit");
    expect(await getTexts("nl")).toContain("Agenda");
    expect(await getTexts("en")).toContain("About us");
    expect(await getTexts("nl")).toHaveLength(4);
  });

  it("refreshes after a change visitors can see", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const { links } = await find();
    vi.mocked(revalidateTag).mockClear();
    await update("nl", rename(links, "Edit"), "draft");
    expect(revalidateTag).not.toHaveBeenCalled();
    await update("nl", rename(links, "Edit"));
    expect(revalidateTag).toHaveBeenCalledWith("menu", { expire: 0 });
    vi.mocked(revalidateTag).mockClear();
    await payload.updateGlobal({
      slug,
      overrideAccess: true,
      data: { _status: "draft" },
    });
    expect(revalidateTag).toHaveBeenCalledWith("menu", { expire: 0 });
  });
});

describe("publishing", () => {
  const link = (text: string, url = "/map"): Partial<Link> => ({
    text,
    type: "url",
    url,
  });

  it("needs the texts in both languages, also after moving links", async () => {
    await addMenu(payload);
    const { links } = await find();
    const reordered = [link("New"), ...links.toReversed()];
    expect(await getErrors(update("nl", reordered))).toEqual([
      `Link 1 → Tekst → ${MISSING}`,
    ]);
    expect(await getErrors(update("nl", links.toReversed()))).toBeUndefined();
    expect((await getTexts("en"))[0]).toBe("About us");
  });

  it("refuses more links than fit", async () => {
    const many = (count: number, onPhones: boolean) =>
      Array.from({ length: count }, () => ({ ...link("A"), onPhones }));
    const publish = async (links: Partial<Link>[]) => {
      const draft = await update("nl", links, "draft");
      const english = draft.links.map((link) => ({ ...link, text: "B" }));
      return getErrors(update("en", english));
    };
    expect(await publish(many(MAX_LINKS + 1, false))).toHaveLength(1);
    expect(await publish(many(MAX_ON_PHONES + 1, true))).toHaveLength(1);
    expect(await publish([])).toHaveLength(1);
    // Payload checks this one itself, since it's not a draft
    const wrong = await update("nl", [link("A")], "draft");
    expect(
      await getErrors(update("en", [{ ...wrong.links[0], url: "/en/map" }])),
    ).toHaveLength(1);
    expect(
      await publish([
        ...many(MAX_ON_PHONES, true),
        ...many(MAX_LINKS - MAX_ON_PHONES, false),
      ]),
    ).toBeUndefined();
  });

  it("refuses a wrong URL, also in a draft, but not one that isn't used", async () => {
    const save = (data: Partial<Link>) =>
      getErrors(update("nl", [{ ...link("A"), ...data }], "draft"));
    expect((await save({ url: "/en/map" }))?.[0]).toMatch(/^Link 1 → URL → /);
    expect((await save({ url: "javascript:alert(1)" }))?.[0]).toMatch(/URL/);
    expect(await save({ url: "/en/map", type: "page" })).toBeUndefined();
    expect(await save({ url: "example.org" })).toBeUndefined();
    expect((await find()).links[0].url).toBe("https://example.org");
  });
});

describe("access", () => {
  beforeEach(() => addMenu(payload));

  it("is only for admins", async () => {
    const options = { slug, overrideAccess: false } as const;
    const data = { _status: "draft" } as const;
    for (const user of others) {
      await expect(payload.findGlobal({ ...options, user })).rejects.toThrow();
      await expect(
        payload.updateGlobal({ ...options, user, draft: true, data }),
      ).rejects.toThrow();
      await expect(
        payload.findGlobalVersions({ ...options, user }),
      ).rejects.toThrow();
    }
    const user = as("admin");
    await expect(
      payload.updateGlobal({ ...options, user, draft: true, data }),
    ).resolves.toBeTruthy();
    const { links, translations } = await payload.findGlobal({
      ...options,
      user,
      draft: true,
    });
    expect(translations?.[`links.${links[1].id}.text`]).toEqual({
      nl: "Kaart",
      en: "Map",
    });
  });

  it("isn't there for visitors of the API", async () => {
    for (const path of ["/menu", "/menu?draft=true", "/menu/versions"]) {
      const response = await handleEndpoints({
        config,
        request: new Request(`http://localhost/api/globals${path}`),
      });
      expect(response.status, path).toBeGreaterThanOrEqual(400);
      expect(await response.text()).not.toContain("Agenda");
    }
  });

  it("goes back to the published version in both languages", async () => {
    const { links } = await find();
    const english = (await find("en")).links;
    await update("nl", rename(links, "Edit nl"), "draft");
    await update("en", rename(english, "Edit en"), "draft");
    const global = payload.globals.config.find(
      (global) => global.slug === slug,
    )!;
    const revert = (global.endpoints || []).find(({ path }) =>
      path.includes("revert"),
    )!;
    const run = async (user?: TypedUser) =>
      revert.handler(await createLocalReq({ user }, payload));
    for (const user of others) expect((await run(user)).status).toBe(403);
    expect((await run(as("admin"))).status).toBe(200);
    expect((await find("nl")).links[0].text).toBe("Agenda");
    expect((await find("en")).links[0].text).toBe("Agenda");
  });
});
