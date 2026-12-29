// Checks what the website shows of the CMS, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { revalidateTag } from "next/cache";
import { getPayload, type Payload } from "payload";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { getCafe, getCafes } from "@/app/data/cafes";
import { getFestival, getFestivals } from "@/app/data/festivals";
import { getMovedSlug } from "@/app/data/redirects";
import type { Cafe, Festival } from "./payload-types";
import { getToday } from "./utils/today";

// The cache only works within Next.js
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: (getData: unknown) => getData,
}));
// Like for visitors, see preview.cms.test.ts for previews
vi.mock("next/headers", () => ({
  draftMode: async () => ({ isEnabled: false }),
}));

let payload: Payload;

// Publishing needs both languages, so that's a second step
const createFestival = async (slug: string, data: Partial<Festival> = {}) => {
  const { _status = "published", ...rest } = data;
  const { id } = await payload.create({
    collection: "festivals",
    locale: "nl",
    draft: true,
    overrideAccess: true,
    data: {
      name: "Festival",
      slug,
      dates: [{ date: "2027-01-05T12:00:00.000Z" }],
      startTime: "10:00",
      endTime: "12:00",
      location: "Hall",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      description: "Nederlands",
      ...rest,
      _status: "draft",
    },
  });
  return payload.update({
    collection: "festivals",
    id,
    locale: "en",
    draft: _status === "draft",
    overrideAccess: true,
    data: { description: "English", _status },
  });
};

/** Straight into the database, like from before translations were required. */
const removeTranslation = (
  collection: "cafes" | "festivals",
  id: number,
  field: string,
) =>
  payload.db.updateOne({
    collection,
    id,
    data: { [field]: { nl: "Nederlands", en: null } },
  });

const update = (
  id: number,
  data: Partial<Festival>,
  options: { draft?: boolean } = {},
) =>
  payload.update({
    collection: "festivals",
    id,
    overrideAccess: true,
    data: { _status: "published", ...data },
    ...options,
  });

const getSlugs = async () => (await getFestivals("nl")).map(({ slug }) => slug);

const redirect = async (slug: string) =>
  getMovedSlug("festivals", slug, await getFestivals("nl"));

beforeAll(async () => {
  payload = await getPayload({ config });
}, 60_000);

beforeEach(async () => {
  for (const collection of ["redirects", "cafes", "festivals"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
  vi.mocked(revalidateTag).mockClear();
});

afterEach(() => vi.unstubAllEnvs());

it("shows published festivals, without drafts", async () => {
  await createFestival("published");
  await createFestival("draft", { _status: "draft" });
  expect(await getSlugs()).toEqual(["published"]);
  expect(await getFestival("draft", "nl")).toBeUndefined();
});

it("doesn't show an unpublished edit", async () => {
  const { id } = await createFestival("one");
  await update(id, { name: "Edit", _status: "draft" }, { draft: true });
  expect((await getFestival("one", "nl"))?.name).toBe("Festival");
});

it("hides a festival that's unpublished", async () => {
  const { id } = await createFestival("one");
  await update(id, { _status: "draft" });
  expect(await getSlugs()).toEqual([]);
});

it("shows texts in the requested language, or else in Dutch", async () => {
  await createFestival("one");
  const { id } = await createFestival("two");
  await removeTranslation("festivals", id, "description");
  const getText = async (slug: string, locale: string) =>
    (await getFestival(slug, locale))?.description;
  expect(await getText("one", "en")).toBe("English");
  expect(await getText("one", "nl")).toBe("Nederlands");
  expect(await getText("two", "en")).toBe("Nederlands");
  // Payload has more than languages here, like all of them at once
  expect(await getText("one", "all")).toBe("Nederlands");
});

it("redirects older slugs to the current one", async () => {
  const { id } = await createFestival("one");
  await update(id, { slug: "two" });
  await update(id, { slug: "three" });
  expect(await redirect("one")).toBe("three");
  expect(await redirect("two")).toBe("three");
  expect(await redirect("unknown")).toBeUndefined();
});

it("doesn't redirect to something that's hidden", async () => {
  const { id } = await createFestival("one");
  await update(id, { slug: "secret" });
  await update(id, { _status: "draft" });
  expect(await redirect("one")).toBeUndefined();
});

it("doesn't redirect to a slug that isn't published yet", async () => {
  const { id } = await createFestival("one");
  await update(id, { slug: "two" });
  await update(id, { slug: "secret", _status: "draft" }, { draft: true });
  expect(await redirect("one")).toBe("two");
});

it("lets the website refresh after a change visitors can see", async () => {
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  const getTags = () => {
    const tags = vi.mocked(revalidateTag).mock.calls.map(([tag]) => tag);
    vi.mocked(revalidateTag).mockClear();
    return [...new Set(tags)].sort();
  };
  const { id } = await createFestival("one");
  expect(getTags()).toEqual(["festivals"]);
  await update(id, { slug: "two" });
  expect(getTags()).toEqual(["festivals", "redirects"]);
  await update(id, { name: "Edit", _status: "draft" }, { draft: true });
  expect(getTags()).toEqual([]);
  // Also when there's a draft
  await update(id, { _status: "draft" });
  expect(getTags()).toEqual(["festivals"]);
  await update(id, { name: "Edit 2", _status: "draft" }, { draft: true });
  expect(getTags()).toEqual([]);
  await update(id, {});
  expect(getTags()).toEqual(["festivals"]);
  await payload.delete({ collection: "festivals", id, overrideAccess: true });
  expect(getTags()).toEqual(["festivals", "redirects"]);
});

it("doesn't refresh the website for something that was never published", async () => {
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  const { id } = await createFestival("one", { _status: "draft" });
  await update(id, { name: "Edit", _status: "draft" }, { draft: true });
  await update(id, { name: "Edit 2", _status: "draft" });
  await payload.delete({ collection: "festivals", id, overrideAccess: true });
  // Deleting always removes redirects to it, but there are none
  expect(revalidateTag).not.toHaveBeenCalled();
});

describe("Repair Cafés", () => {
  const SECRET = "secret-value";

  const createCafe = async (slug: string, data: Partial<Cafe> = {}) => {
    const { _status = "published", ...rest } = data;
    const { id } = await payload.create({
      collection: "cafes",
      locale: "nl",
      draft: true,
      overrideAccess: true,
      data: {
        name: slug,
        slug,
        address: "Main street 1",
        city: "Amsterdam",
        district: "Centrum",
        latitude: 52.37,
        longitude: 4.88,
        openingTimes: [
          {
            rrule: "FREQ=WEEKLY;BYDAY=TU",
            startTime: "10:00",
            endTime: "12:00",
          },
        ],
        closedText: "Nederlands",
        internal: { requests: SECRET, notes: SECRET, contact: SECRET },
        ...rest,
        _status: "draft",
      },
    });
    return payload.update({
      collection: "cafes",
      id,
      locale: "en",
      draft: _status === "draft",
      overrideAccess: true,
      data: { closedText: "English", _status },
    });
  };
  const updateCafe = (id: number, data: Partial<Cafe>) =>
    payload.update({
      collection: "cafes",
      id,
      overrideAccess: true,
      data: { _status: "published", ...data },
    });
  const getSlugs = async () => (await getCafes("nl")).map(({ slug }) => slug);
  const day = (days: number) => `${getToday().add({ days })}T12:00:00.000Z`;

  it("only shows the ones that are on the website, sorted by name", async () => {
    await createCafe("zebra");
    await createCafe("draft", { _status: "draft" });
    await createCafe("Apple");
    await createCafe("starts-today", { startDate: day(0) });
    await createCafe("starts-tomorrow", { startDate: day(1) });
    await createCafe("stops-today", { endDate: day(0) });
    await createCafe("stopped-yesterday", { endDate: day(-1) });
    const names = (await getCafes("nl")).map(({ name }) => name);
    expect(names).toEqual(["Apple", "starts-today", "stops-today", "zebra"]);
    expect(await getCafe("draft", "nl")).toBeUndefined();
  });

  it("doesn't need the database again when one starts or stops", async () => {
    await createCafe("starts-tomorrow", { startDate: day(1) });
    await createCafe("stops-today", { endDate: day(0) });
    expect(await getSlugs()).toEqual(["stops-today"]);
    vi.stubEnv("E2E_NOW", day(1));
    expect(await getSlugs()).toEqual(["starts-tomorrow"]);
  });

  it("never has internal fields", async () => {
    await createCafe("one");
    const cafes = [...(await getCafes("nl")), ...(await getCafes("en"))];
    expect(cafes).toHaveLength(2);
    expect(JSON.stringify(cafes)).not.toContain(SECRET);
    for (const cafe of cafes) expect(cafe.internal ?? {}).toEqual({});
  });

  it("has texts in the requested language, or else in Dutch", async () => {
    await createCafe("one");
    const { id } = await createCafe("two");
    await removeTranslation("cafes", id, "closedText");
    expect((await getCafe("one", "en"))?.closedText).toBe("English");
    expect((await getCafe("one", "nl"))?.closedText).toBe("Nederlands");
    expect((await getCafe("two", "en"))?.closedText).toBe("Nederlands");
  });

  it("redirects older slugs, unless it's no longer on the website", async () => {
    const { id } = await createCafe("one");
    await updateCafe(id, { slug: "two" });
    const getNewSlug = async () =>
      getMovedSlug("cafes", "one", await getCafes("nl"));
    expect(await getNewSlug()).toBe("two");
    // A festival with the same id is something else
    expect(await getMovedSlug("festivals", "one", [{ id, slug: "x" }])).toBe(
      undefined,
    );
    await updateCafe(id, { endDate: day(-1) });
    expect(await getSlugs()).toEqual([]);
    expect(await getNewSlug()).toBeUndefined();
  });

  it("lets the website refresh after a change", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const { id } = await createCafe("one");
    expect(revalidateTag).toHaveBeenCalledWith("cafes", { expire: 0 });
    vi.mocked(revalidateTag).mockClear();
    await payload.delete({ collection: "cafes", id, overrideAccess: true });
    expect(revalidateTag).toHaveBeenCalledWith("cafes", { expire: 0 });
  });
});
