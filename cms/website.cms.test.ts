// Checks what the website shows of the CMS, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { revalidateTag } from "next/cache";
import { getPayload, type Payload } from "payload";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { getFestival, getFestivals } from "@/app/data/festivals";
import { getRedirect } from "@/app/data/redirects";
import type { Festival } from "./payload-types";

// The cache only works within Next.js
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: (getData: unknown) => getData,
}));

let payload: Payload;

const createFestival = (slug: string, data: Partial<Festival> = {}) =>
  payload.create({
    collection: "festivals",
    locale: "nl",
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
      _status: "published",
      ...data,
    },
  });

const update = (
  id: number,
  data: Partial<Festival>,
  options: { locale?: "nl" | "en"; draft?: boolean } = {},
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
  getRedirect("festivals", slug, await getFestivals("nl"));

beforeAll(async () => {
  payload = await getPayload({ config });
}, 60_000);

beforeEach(async () => {
  for (const collection of ["redirects", "festivals"] as const)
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
  const { id } = await createFestival("one");
  await createFestival("two");
  await update(id, { description: "English" }, { locale: "en" });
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
  expect(await redirect("one")).toBe("/festival/three");
  expect(await redirect("two")).toBe("/festival/three");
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
  expect(await redirect("one")).toBe("/festival/two");
});

it("lets the website refresh after every change", async () => {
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
  await update(id, { _status: "draft" });
  expect(getTags()).toEqual(["festivals"]);
  await payload.delete({ collection: "festivals", id, overrideAccess: true });
  expect(getTags()).toEqual(["festivals", "redirects"]);
});
