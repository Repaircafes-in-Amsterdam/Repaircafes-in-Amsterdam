// Checks what visitors can get from the API, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, handleEndpoints, type Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Cafe } from "./payload-types";
import { getToday } from "./utils/today";

const SECRET = "secret-value";
const PASSWORD = "only-for-this-test";

let payload: Payload;
let published: Cafe;
let other: Cafe;
let hidden: Cafe;
let managerToken: string;

const get = async (path: string, token?: string) => {
  const response = await handleEndpoints({
    config,
    request: new Request(`http://localhost/api${path}`, {
      headers: token
        ? { Authorization: `JWT ${token}`, "Accept-Language": "en" }
        : {},
    }),
  });
  return { status: response.status, body: await response.text() };
};

const createCafe = (name: string, options: Partial<Cafe> = {}) =>
  payload.create({
    collection: "cafes",
    overrideAccess: true,
    data: {
      name,
      // Generated from the name
      slug: "",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      _status: "published",
      ...options,
    },
  });

const internal = (value: string) => ({
  requests: value,
  notes: value,
  contact: value,
});

beforeAll(async () => {
  payload = await getPayload({ config });
  // Refused requests are logged as errors, but that's what we test
  payload.logger.level = "silent";
  // The first user always becomes an admin
  for (const name of ["admin", "manager"])
    await payload.create({
      collection: "users",
      overrideAccess: true,
      data: {
        name,
        email: `${name}@example.test`,
        password: PASSWORD,
        role: "community-manager",
      },
    });
  const { token } = await payload.login({
    collection: "users",
    data: { email: "manager@example.test", password: PASSWORD },
  });
  managerToken = token!;

  published = await createCafe("Published", {
    internal: internal(SECRET),
  });
  other = await createCafe("Other", { internal: internal(SECRET) });
  hidden = await createCafe("Hidden", {
    internal: internal(SECRET),
    _status: "draft",
  });
}, 60_000);

afterAll(() => payload?.destroy());

describe("visitors", () => {
  it.each([
    "/cafes?limit=0",
    "/cafes?limit=0&depth=5&locale=all&showHiddenFields=true",
    "/cafes?limit=0&draft=true",
    "/cafes?select[internal]=true",
    "/cafes?select[internal][notes]=true",
    "/cafes?populate[cafes][internal]=true",
  ])("don't get internal fields or hidden cafés from %s", async (path) => {
    const { status, body } = await get(path);
    expect(status).toBe(200);
    expect(JSON.parse(body).totalDocs).toBe(2);
    expect(body).not.toContain(SECRET);
    expect(body).not.toContain("Hidden");
  });

  it("can open a published café, without its internal fields", async () => {
    const { status, body } = await get(`/cafes/${published.id}`);
    expect(status).toBe(200);
    expect(JSON.parse(body).name).toBe("Published");
    expect(body).not.toContain(SECRET);
  });

  it("can't open a hidden café", async () => {
    expect((await get(`/cafes/${hidden.id}`)).status).toBe(404);
    expect((await get(`/cafes/${hidden.id}?draft=true`)).status).toBe(404);
  });

  it("can't see earlier versions", async () => {
    expect((await get("/cafes/versions")).status).toBe(403);
  });

  // The results or their order would tell what's in them
  it.each(["requests", "notes", "contact"])(
    "can't filter or sort on internal.%s",
    async (field) => {
      for (const path of [
        `/cafes?where[internal.${field}][contains]=${SECRET}`,
        `/cafes?where[or][0][and][0][internal.${field}][contains]=${SECRET}`,
        `/cafes/count?where[internal.${field}][contains]=${SECRET}`,
        `/cafes?sort=internal.${field}`,
        `/cafes?sort=-internal.${field}`,
      ])
        expect((await get(path)).status, path).toBe(400);
    },
  );

  it("don't get an unpublished edit of a published café", async () => {
    await payload.update({
      collection: "cafes",
      id: other.id,
      draft: true,
      overrideAccess: true,
      data: { name: "Unpublished edit", _status: "draft" },
    });
    for (const path of ["/cafes", `/cafes/${other.id}`])
      for (const query of ["", "?draft=true"])
        expect((await get(path + query)).body).not.toContain(
          "Unpublished edit",
        );
  });
});

describe("a café with a start or end date", () => {
  const day = (days: number) => `${getToday().add({ days })}T12:00:00.000Z`;

  it.each([
    ["starts today", { startDate: day(0) }, true, "Yes"],
    ["starts tomorrow", { startDate: day(1) }, false, "No, starts on"],
    ["stops today", { endDate: day(0) }, true, "Yes, until"],
    ["stopped yesterday", { endDate: day(-1) }, false, "No, stopped after"],
  ])("that %s", async (name, dates, isVisible, status) => {
    const { id } = await createCafe(name, dates);
    const forVisitors = await get(`/cafes/${id}`);
    const inList = await get(`/cafes?where[id][equals]=${id}`);
    const forManagers = await get(`/cafes/${id}`, managerToken);
    const managerList = await get("/cafes?limit=0&draft=true", managerToken);
    await payload.delete({ collection: "cafes", id, overrideAccess: true });

    expect(forVisitors.status).toBe(isVisible ? 200 : 404);
    expect(forVisitors.body).not.toContain("websiteStatus");
    expect(JSON.parse(inList.body).totalDocs).toBe(isVisible ? 1 : 0);
    expect(JSON.parse(forManagers.body).websiteStatus).toContain(status);
    const inManagerList = JSON.parse(managerList.body).docs.find(
      (cafe: Cafe) => cafe.id === id,
    );
    expect(inManagerList.websiteStatus).toContain(status);
  });
});

describe("a postcode", () => {
  it("is saved in the usual format", async () => {
    const cafe = await createCafe("Postcode", { postcode: "1012ab" });
    expect(cafe.postcode).toBe("1012 AB");
    await payload.delete({
      collection: "cafes",
      id: cafe.id,
      overrideAccess: true,
    });
  });
});

describe("community managers", () => {
  it("get everything", async () => {
    const { status, body } = await get("/cafes?limit=0", managerToken);
    expect(status).toBe(200);
    const { docs } = JSON.parse(body);
    expect(docs).toHaveLength(3);
    for (const cafe of docs) expect(cafe.internal.notes).toContain(SECRET);
  });
});

describe("looking up an address", () => {
  const paths = [
    "/cafes/lookup-address?address=Balistraat+48",
    "/cafes/lookup-org-page?link=https://www.repaircafe.org/cafe/diemen",
  ];

  it.each(paths)("isn't possible for visitors: %s", async (path) => {
    const fetch = vi.spyOn(globalThis, "fetch");
    expect((await get(path)).status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRestore();
  });

  it("works for community managers", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url) =>
        // No results, from either of them
        Response.json(
          String(url).includes("pdok") ? { response: { docs: [] } } : [],
        ),
      );
    const [address, orgPage] = await Promise.all(
      paths.map((path) => get(path, managerToken)),
    );
    const invalid = await get("/cafes/lookup-org-page?link=x", managerToken);
    fetch.mockRejectedValue(new Error("Offline"));
    const failed = await get(paths[0], managerToken);
    fetch.mockRestore();

    expect(address.status).toBe(200);
    expect(JSON.parse(address.body)).toEqual({ isExact: false, addresses: [] });
    expect(orgPage.status).toBe(404);
    expect(invalid.status).toBe(400);
    expect(failed.status).toBe(502);
  });
});

describe("previewing openings", () => {
  const post = (body: string, token?: string) =>
    handleEndpoints({
      config,
      request: new Request("http://localhost/api/cafes/preview-openings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `JWT ${token}` }),
        },
        body,
      }),
    });
  const schedule = JSON.stringify({
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
    ],
  });

  it("isn't possible for visitors", async () => {
    expect((await post(schedule)).status).toBe(403);
  });

  it("works for community managers", async () => {
    const response = await post(schedule, managerToken);
    expect(response.status).toBe(200);
    const { openings } = await response.json();
    expect(openings.length).toBeGreaterThan(50);
    expect((await post("null", managerToken)).status).toBe(400);
  });
});

describe("a draft", () => {
  const update = (openingTimes: Partial<Cafe["openingTimes"][number]>[]) =>
    payload.update({
      collection: "cafes",
      id: hidden.id,
      draft: true,
      overrideAccess: true,
      data: {
        openingTimes: openingTimes as Cafe["openingTimes"],
        _status: "draft",
      },
    });

  it("can't be saved with a rule that isn't right", async () => {
    const right = { rrule: "FREQ=WEEKLY;BYDAY=TU" };
    await expect(
      update([
        right,
        { rrule: "FREQ=MONTHLY;BYSETPOS=1;BYDAY=WE;INTERVAL=2" },
        { rrule: "FREQ=MONHLY;BYSETPOS=1;BYDAY=WE;INTERVAL=1" },
      ]),
    ).rejects.toMatchObject({
      data: {
        errors: [
          { path: "openingTimes.1.rrule" },
          { path: "openingTimes.2.rrule" },
        ],
      },
    });
  });

  it("can be saved when it isn't filled in yet", async () => {
    // Without times, and without a rule
    const { openingTimes } = await update([
      { rrule: "FREQ=WEEKLY;BYDAY=TU" },
      {},
    ]);
    expect(openingTimes).toHaveLength(2);
  });
});

describe("checking a rule", () => {
  const check = (rrule: string, token?: string) =>
    get(`/cafes/check-rrule?${new URLSearchParams({ rrule })}`, token);

  it("isn't possible for visitors", async () => {
    expect((await check("FREQ=WEEKLY;BYDAY=TU")).status).toBe(403);
  });

  it("says what's wrong with it", async () => {
    const right = await check("FREQ=WEEKLY;BYDAY=TU", managerToken);
    const wrong = await check("FREQ=MONTHLY;BYMONTHDAY=15", managerToken);
    expect(JSON.parse(right.body)).toEqual({});
    expect(JSON.parse(wrong.body).problem).toBe(
      "The website can't describe this rule",
    );
  });
});
