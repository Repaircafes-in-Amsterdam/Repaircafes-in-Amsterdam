// Checks who sees which draft on the website, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, type Payload } from "payload";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import getEvents from "@/app/actions/getEvents";
import { GET as startPreview } from "@/app/api/preview/start/route";
import { POST as stopPreview } from "@/app/api/preview/stop/route";
import { PATH_HEADER } from "@/app/constants";
import { getCafe, getCafes } from "@/app/data/cafes";
import { getFestival, getFestivals } from "@/app/data/festivals";
import { getPage, getPages } from "@/app/data/pages";
import { getPreviewBar } from "@/app/data/preview";
import getMapData from "@/app/utils/getMapData";
import { paragraph, richText } from "./pageContents/richText";
import type { Cafe, Festival, Page } from "./payload-types";
import { isRichText } from "./utils/richText";
import { getToday } from "./utils/today";

const SECRET = "secret-value";

// What Next.js knows about the request
const request = vi.hoisted(() => ({ isDraft: false, headers: new Headers() }));
vi.mock("next/headers", () => ({
  draftMode: async () => ({
    isEnabled: request.isDraft,
    enable: () => (request.isDraft = true),
    disable: () => (request.isDraft = false),
  }),
  headers: async () => request.headers,
}));
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: (getData: unknown) => getData,
}));

let payload: Payload;
let cookie: string;

/** Opens a page of the website, by default as a community manager who's previewing. */
const open = (path: string, { isDraft = true, isLoggedIn = true } = {}) => {
  request.isDraft = isDraft;
  request.headers = new Headers({
    [PATH_HEADER]: path,
    ...(isLoggedIn && { Cookie: cookie }),
  });
};

const createCafe = async (slug: string, data: Partial<Cafe> = {}) => {
  const cafe = await payload.create({
    collection: "cafes",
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
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      internal: { requests: SECRET, notes: SECRET, contact: SECRET },
      ...data,
      _status: "draft",
    },
  });
  return cafe.id;
};

const saveCafe = (id: number, data: Partial<Cafe>) =>
  payload.update({
    collection: "cafes",
    id,
    draft: data._status !== "published",
    overrideAccess: true,
    data: { _status: "draft", ...data },
  });

/** Published, with a newer draft */
const createEdited = async (slug: string, draft: Partial<Cafe> = {}) => {
  const id = await createCafe(slug);
  await saveCafe(id, { _status: "published" });
  await saveCafe(id, { name: `${slug} draft`, ...draft });
  return id;
};

const createFestival = (slug: string, data: Partial<Festival> = {}) =>
  payload.create({
    collection: "festivals",
    draft: true,
    overrideAccess: true,
    data: { name: slug, slug, ...data, _status: "draft" } as Festival,
  });

const createPage = (slug: string, data: Partial<Page> = {}) =>
  payload.create({
    collection: "pages",
    draft: true,
    overrideAccess: true,
    data: {
      title: slug,
      slug,
      generateSlug: false,
      ...data,
      _status: "draft",
    } as Page,
  });

const getNames = async () => (await getCafes("nl")).map(({ name }) => name);
const day = (days: number) => `${getToday().add({ days })}T12:00:00.000Z`;

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
  const login = { email: "manager@example.org", password: "only-for-tests" };
  await payload.create({
    collection: "users",
    overrideAccess: true,
    // The first one becomes an admin
    data: {
      ...login,
      name: "Admin",
      email: "admin@example.org",
      role: "admin",
    },
  });
  await payload.create({
    collection: "users",
    overrideAccess: true,
    data: { ...login, name: "Manager", role: "community-manager" },
  });
  const { token } = await payload.login({ collection: "users", data: login });
  cookie = `payload-token=${token}`;
}, 60_000);

afterAll(() => payload?.destroy());

beforeEach(async () => {
  for (const collection of [
    "redirects",
    "cafes",
    "festivals",
    "pages",
  ] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
});

it("shows the draft of only the open page", async () => {
  await createEdited("one");
  await createEdited("two");
  await createCafe("never-published");
  open("/cafe/one");
  expect((await getNames()).sort()).toEqual(["one draft", "two"]);
  expect((await getCafe("one", "nl"))?.name).toBe("one draft");
  open("/en/cafe/two");
  expect((await getNames()).sort()).toEqual(["one", "two draft"]);
  open("/cafe/never-published");
  expect((await getNames()).sort()).toEqual(["never-published", "one", "two"]);
  for (const path of ["/", "/map", "/events/one", "/festival/one"]) {
    open(path);
    expect((await getNames()).sort()).toEqual(["one", "two"]);
  }
});

it.each([
  { isDraft: false, isLoggedIn: false },
  { isDraft: true, isLoggedIn: false },
  { isDraft: false, isLoggedIn: true },
])("never shows a draft with %o", async (visitor) => {
  await createEdited("one", { address: SECRET });
  await createCafe("never-published", { address: SECRET });
  await createFestival("festival", { address: SECRET });
  await createPage("page", { title: SECRET });
  for (const path of [
    "/cafe/one",
    "/cafe/never-published",
    "/festival/festival",
    "/page",
  ]) {
    open(path, visitor);
    expect(await getNames()).toEqual(["one"]);
    expect(await getFestivals("nl")).toEqual([]);
    expect(await getPages("nl")).toEqual([]);
    const shown = [
      await getCafes("nl"),
      await getMapData("nl"),
      await getEvents({ locale: "nl" }),
      await getPreviewBar("nl"),
    ];
    expect(JSON.stringify(shown)).not.toContain(SECRET);
    expect(JSON.stringify(shown)).not.toContain("draft");
    expect((await getPreviewBar("nl"))?.name).toBeUndefined();
  }
});

it("follows the access rules of the user", async () => {
  await createEdited("one");
  await createCafe("never-published");
  // Someone who can log in, but isn't a manager. Like organisers once they have an account (#97).
  const auth = vi.spyOn(payload, "auth").mockResolvedValue({
    permissions: {} as never,
    user: { id: 99, collection: "users", role: "organiser" } as never,
  });
  open("/cafe/one");
  expect(await getNames()).toEqual(["one"]);
  open("/cafe/never-published");
  expect(await getNames()).toEqual(["one"]);
  expect(auth).toHaveBeenCalled();
  auth.mockRestore();
});

it("never has internal fields", async () => {
  await createEdited("one", {
    internal: { requests: SECRET, notes: SECRET, contact: SECRET },
  });
  open("/cafe/one");
  const cafes = await getCafes("nl");
  expect(cafes[0].name).toBe("one draft");
  expect(JSON.stringify(cafes)).not.toContain(SECRET);
  for (const cafe of cafes) expect(cafe.internal ?? {}).toEqual({});
});

it("uses the draft for the map and the agenda", async () => {
  await createEdited("one", {
    latitude: 52.4,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TH", startTime: "13:00", endTime: "15:00" },
    ],
  });
  const getTimes = async () => {
    const events = await getEvents({ locale: "nl", numMonths: 3 });
    return [...new Set(events.map(({ startTime }) => startTime))];
  };
  open("/cafe/one");
  expect((await getMapData("nl"))[0].latitude).toBe(52.4);
  expect(await getTimes()).toEqual(["13:00"]);
  open("/");
  expect((await getMapData("nl"))[0].latitude).toBe(52.37);
  expect(await getTimes()).toEqual(["10:00"]);
});

it("shows planned and stopped Repair Cafés on their own page", async () => {
  for (const [slug, data] of Object.entries({
    planned: { startDate: day(10) },
    stopped: { endDate: day(-10) },
  })) {
    const id = await createCafe(slug, data);
    await saveCafe(id, { _status: "published" });
    open("/");
    expect(await getMapData("nl")).toEqual([]);
    open(`/cafe/${slug}`);
    expect(await getMapData("nl")).toMatchObject([{ slug }]);
  }
});

it("has the texts of the requested language", async () => {
  const id = await createCafe("one", { moreInfo: "Nederlands" });
  await payload.update({
    collection: "cafes",
    id,
    locale: "en",
    draft: true,
    overrideAccess: true,
    data: { moreInfo: "English", _status: "draft" },
  });
  open("/en/cafe/one");
  expect((await getCafe("one", "en"))?.moreInfo).toBe("English");
  expect((await getCafe("one", "nl"))?.moreInfo).toBe("Nederlands");
});

it("finds a draft with a new slug on both pages", async () => {
  await createEdited("old", { slug: "new" });
  for (const slug of ["old", "new"]) {
    open(`/cafe/${slug}`);
    expect(await getCafes("nl")).toMatchObject([{ slug, name: "old draft" }]);
  }
});

it("handles an incomplete Repair Café", async () => {
  await payload.create({
    collection: "cafes",
    draft: true,
    overrideAccess: true,
    data: {
      name: "Empty",
      slug: "empty",
      city: null,
      openingTimes: [{ rrule: "FREQ=WEEKLY;BYDAY=TU" }, { startTime: "10:00" }],
      extraDates: [{ startTime: "10:00" }, { date: day(1) }],
      closedPeriods: [{}],
      _status: "draft",
    } as unknown as Cafe,
  });
  open("/cafe/empty");
  expect(await getCafe("empty", "nl")).toMatchObject({
    address: "",
    openingTimes: [],
  });
  expect(await getMapData("nl")).toEqual([]);
  expect(await getEvents({ locale: "nl" })).toEqual([]);
});

it("handles an incomplete festival", async () => {
  const dates = [{ date: day(1) }, {}] as Festival["dates"];
  await createFestival("empty");
  await createFestival("no-times", { dates });
  await createFestival("half", { dates, startTime: "10:00", endTime: "12:00" });
  for (const [slug, days] of [
    ["empty", 0],
    ["no-times", 0],
    ["half", 1],
  ] as const) {
    open(`/festival/${slug}`);
    expect((await getFestival(slug, "nl"))?.dates).toHaveLength(days);
    expect(await getEvents({ locale: "nl" })).toHaveLength(days);
  }
});

it("shows the draft of only the open page of the CMS", async () => {
  const text = (words: string) => ({
    blockType: "text" as const,
    text: richText(paragraph(words)),
  });
  const { id, content } = await createPage("one", {
    title: "Een",
    description: "Een",
    content: [text("Nederlands")],
  });
  const save = (locale: "nl" | "en", data: Partial<Page>) =>
    payload.update({
      collection: "pages",
      id,
      locale,
      draft: data._status === "draft",
      overrideAccess: true,
      data,
    });
  await save("en", {
    title: "One",
    description: "One",
    content: [{ ...text("English"), id: content[0].id }],
    _status: "published",
  });
  await save("en", { title: "One draft", _status: "draft" });
  await createPage("two");

  open("/en/one");
  expect((await getPages("en")).map(({ title }) => title)).toEqual([
    "One draft",
  ]);
  expect(await getPreviewBar("en")).toEqual({
    path: "/en/one",
    name: "One draft",
  });
  expect((await getPage("one", "nl"))?.title).toBe("Een");
  open("/two");
  expect((await getPages("nl")).map(({ title }) => title)).toEqual([
    "two",
    "Een",
  ]);
  for (const path of ["/", "/cafe/one", "/map"]) {
    open(path);
    expect((await getPages("en")).map(({ title }) => title)).toEqual(["One"]);
  }
});

it("handles an incomplete page", async () => {
  await createPage("empty");
  open("/empty");
  expect(await getPage("empty", "nl")).toMatchObject({
    description: "",
    content: [],
  });
  await createPage("half", {
    content: [
      { blockType: "text" },
      { blockType: "video", title: "No link" },
      { blockType: "contact", heading: "No address" },
      { blockType: "faq" },
      { blockType: "faq", items: [{ question: "No answer?" }, {}] },
    ] as Page["content"],
  });
  open("/half");
  const page = await getPage("half", "nl");
  expect(page?.content).toMatchObject([
    { blockType: "faq", items: [] },
    { blockType: "faq", items: [{ question: "No answer?" }] },
  ]);
  const [, faq] = page!.content;
  expect(faq.blockType === "faq" && isRichText(faq.items[0].answer)).toBe(true);
});

it("names what's previewed in the bar", async () => {
  await createEdited("one");
  open("/en/cafe/one");
  const bar = { path: "/en/cafe/one", name: "one draft" };
  expect(await getPreviewBar("en")).toEqual(bar);
  open("/map");
  expect(await getPreviewBar("nl")).toEqual({ path: "/map", name: undefined });
  open("/cafe/one", { isDraft: false });
  expect(await getPreviewBar("nl")).toBeUndefined();
});

const start = (path: string, headers = { Cookie: cookie }) =>
  startPreview(
    new Request(
      `http://localhost/api/preview/start?${new URLSearchParams({ path })}`,
      { headers },
    ),
  );

it("only starts after logging in", async () => {
  open("/", { isDraft: false });
  expect((await start("/cafe/one", { Cookie: "" })).status).toBe(403);
  expect(request.isDraft).toBe(false);
  const response = await start("/cafe/one");
  expect(response.headers.get("Location")).toBe("/cafe/one");
  expect(request.isDraft).toBe(true);
});

it.each(["https://example.org", "//example.org", "/\\example.org", ""])(
  "doesn't redirect to %o",
  async (path) => {
    for (const response of [
      await start(path),
      await stopPreview(stopRequest(path)),
    ])
      expect(response.headers.get("Location")).toBe("/");
  },
);

const stopRequest = (path: string) =>
  new Request("http://localhost/api/preview/stop", {
    method: "POST",
    body: new URLSearchParams({ path }),
  });

it("goes back to a page that visitors have after stopping", async () => {
  await createEdited("one");
  await createCafe("never-published");
  await createPage("new-page");
  // Requests to the API don't have the path of a page
  request.headers = new Headers({ Cookie: cookie });
  for (const [path, location] of [
    ["/cafe/one", "/cafe/one"],
    ["/en/cafe/one", "/en/cafe/one"],
    ["/en/map", "/en/map"],
    ["/cafe/never-published", "/"],
    ["/en/cafe/never-published", "/en"],
    ["/festival/one", "/"],
    ["/en/new-page", "/en"],
  ]) {
    request.isDraft = true;
    const response = await stopPreview(stopRequest(path));
    expect(request.isDraft).toBe(false);
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe(location);
  }
});
