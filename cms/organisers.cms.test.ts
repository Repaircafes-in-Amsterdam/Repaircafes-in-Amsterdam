// Checks what organisers can see and do, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, handleEndpoints, type Payload } from "payload";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { Cafe, Festival, User } from "./payload-types";
import type { Role } from "./roles";

const PASSWORD = "only-for-this-test";
const SECRET = "secret-value";
const NEW = { name: "New", email: "new@example.test", role: "organiser" };

let payload: Payload;
const sendEmail = vi.fn();
let users: Record<string, User>;
let tokens: Record<string, string>;
let own: Cafe;
let shared: Cafe;
let other: Cafe;
let festival: Festival;

const request = async (
  method: string,
  path: string,
  name?: string,
  data?: object,
) => {
  const response = await handleEndpoints({
    config,
    request: new Request(`http://localhost/api${path}`, {
      method,
      headers: {
        "Accept-Language": "en",
        ...(data && { "Content-Type": "application/json" }),
        ...(name && { Authorization: `JWT ${tokens[name]}` }),
      },
      body: data && JSON.stringify(data),
    }),
  });
  const text = await response.text();
  return { status: response.status, text, body: JSON.parse(text) };
};

const get = (path: string, name?: string) => request("GET", path, name);
const invite = (name: string | undefined, data: object) =>
  request("POST", "/users/invite", name, { ...NEW, ...data });

const createCafe = (name: string, _status: "draft" | "published") =>
  payload.create({
    collection: "cafes",
    overrideAccess: true,
    draft: _status === "draft",
    data: {
      name,
      slug: "",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      internal: { requests: SECRET, notes: SECRET, contact: SECRET },
      _status,
    },
  });

const findUser = async (email: string) => {
  const { docs } = await payload.find({
    collection: "users",
    depth: 0,
    overrideAccess: true,
    where: { email: { equals: email } },
  });
  return docs[0];
};

const emails = (docs: User[]) => docs.map(({ email }) => email).sort();
const at = (...names: string[]) => names.map((name) => `${name}@example.test`);

const PEOPLE: [string, Role][] = [
  // The first user always becomes an admin
  ["admin", "admin"],
  ["manager", "community-manager"],
  ["linked", "community-manager"],
  ["organiser", "organiser"],
  ["fellow", "organiser"],
  ["stranger", "organiser"],
  ["nothing", "organiser"],
];

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
  payload.sendEmail = sendEmail;
  await payload.delete({
    collection: "users",
    overrideAccess: true,
    where: {},
  });
  users = {};
  tokens = {};
  // Once, since making passwords and logging in is slow
  for (const [name, role] of PEOPLE) {
    const email = `${name}@example.test`;
    users[name] = await payload.create({
      collection: "users",
      overrideAccess: true,
      data: { name, email, password: PASSWORD, role },
    });
    const { token } = await payload.login({
      collection: "users",
      data: { email, password: PASSWORD },
    });
    tokens[name] = token!;
  }
}, 60_000);

beforeEach(async () => {
  sendEmail.mockReset();
  await payload.delete({
    collection: "users",
    overrideAccess: true,
    where: { email: { not_in: at(...PEOPLE.map(([name]) => name)) } },
  });
  // Their links go with them
  for (const collection of ["cafes", "festivals"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
  own = await createCafe("Own", "draft");
  shared = await createCafe("Shared", "published");
  other = await createCafe("Other", "draft");
  festival = await payload.create({
    collection: "festivals",
    overrideAccess: true,
    draft: true,
    data: { name: "Festival", slug: "", _status: "draft" } as Festival,
  });

  const link = (name: string, data: Partial<User>) =>
    payload.update({
      collection: "users",
      id: users[name].id,
      overrideAccess: true,
      data,
    });
  await link("linked", { cafes: [other.id] });
  await link("organiser", { cafes: [own.id, shared.id], phone: "06-1" });
  await link("fellow", { cafes: [shared.id, other.id], phone: "06-2" });
  await link("stranger", { festivals: [festival.id], phone: "06-3" });
}, 60_000);

afterAll(() => payload?.destroy());

describe("an organiser", () => {
  it("sees their own drafts and what's on the website, not other drafts", async () => {
    for (const draft of ["", "&draft=true"]) {
      const { body } = await get(`/cafes?sort=name${draft}`, "organiser");
      expect(body.docs.map(({ name }: Cafe) => name)).toEqual([
        "Own",
        "Shared",
      ]);
    }
    expect((await get(`/cafes/${other.id}`, "organiser")).status).toBe(404);
    expect((await get("/festivals?draft=true", "organiser")).body.docs).toEqual(
      [],
    );
    const strangers = await get("/festivals?draft=true", "stranger");
    expect(strangers.body.totalDocs).toBe(1);
  });

  it("sees changes to their own that aren't published yet", async () => {
    await payload.update({
      collection: "cafes",
      id: shared.id,
      draft: true,
      overrideAccess: true,
      data: { name: "Changed", _status: "draft" },
    });
    const path = `/cafes/${shared.id}?draft=true`;
    expect((await get(path, "organiser")).body.name).toBe("Changed");
    expect((await get(path, "stranger")).status).toBe(404);
  });

  it("never gets the internal fields", async () => {
    for (const query of [
      "",
      "?draft=true",
      "?draft=true&locale=all&showHiddenFields=true",
      "?draft=true&select[internal]=true",
    ]) {
      const one = await get(`/cafes/${own.id}${query}`, "organiser");
      const list = await get(`/cafes${query}`, "organiser");
      expect(one.status).toBe(200);
      expect(one.text + list.text).not.toContain(SECRET);
    }
    for (const field of ["requests", "notes", "contact"])
      expect(
        (
          await get(
            `/cafes?where[internal.${field}][contains]=${SECRET}`,
            "organiser",
          )
        ).status,
      ).toBe(400);
    expect((await get("/cafes/versions", "organiser")).status).toBe(403);
  });

  it("only sees who they organise something with", async () => {
    const { body, text } = await get("/users", "organiser");
    expect(emails(body.docs)).toEqual(at("fellow", "organiser"));
    const fellow = body.docs.find(({ name }: User) => name === "fellow");
    expect(fellow.phone).toBe("06-2");
    // Not what else they organise, nor whether they use their account
    expect(fellow.cafes).toBeUndefined();
    expect(fellow.status).toBeUndefined();
    expect(text).not.toContain("stranger");
    expect(emails((await get("/users", "nothing")).body.docs)).toEqual(
      at("nothing"),
    );
    expect(
      (await get(`/users?where[cafes][in]=${other.id}`, "organiser")).status,
    ).toBe(400);
  });

  it("can change their own details, but not what they organise", async () => {
    const path = `/users/${users.organiser.id}`;
    const data = {
      phone: "06-9",
      cafes: [other.id],
      festivals: [festival.id],
      role: "admin",
    };
    expect((await request("PATCH", path, "organiser", data)).status).toBe(200);
    expect(await findUser("organiser@example.test")).toMatchObject({
      phone: "06-9",
      cafes: [own.id, shared.id],
      festivals: [],
      role: "organiser",
    });
    const fellow = `/users/${users.fellow.id}`;
    expect(
      (await request("PATCH", fellow, "organiser", { phone: "1" })).status,
    ).toBe(403);
  });
});

describe("who organises something", () => {
  const getOrganisers = async (id: number, name?: string) =>
    (await get(`/cafes/${id}?draft=true&depth=1`, name)).body.organisers;

  it("is visible to managers and fellow organisers", async () => {
    for (const name of ["admin", "manager", "organiser"])
      expect(emails((await getOrganisers(shared.id, name)).docs), name).toEqual(
        at("fellow", "organiser"),
      );
    // Also when it's a community manager
    expect(emails((await getOrganisers(other.id, "manager")).docs)).toEqual(
      at("fellow", "linked"),
    );
  });

  it("lists someone who organises several festivals once", async () => {
    const second = await payload.create({
      collection: "festivals",
      overrideAccess: true,
      draft: true,
      data: { name: "Second", slug: "", _status: "draft" } as Festival,
    });
    await payload.update({
      collection: "users",
      id: users.fellow.id,
      overrideAccess: true,
      data: { festivals: [festival.id, second.id] },
    });
    for (const name of ["admin", "manager", "organiser", "fellow"])
      expect(emails((await getOrganisers(shared.id, name)).docs), name).toEqual(
        at("fellow", "organiser"),
      );
  });

  it("isn't visible to visitors or other organisers", async () => {
    expect((await getOrganisers(shared.id, "stranger")).docs).toEqual([]);
    for (const query of [
      "",
      "?depth=5&showHiddenFields=true",
      "?select[organisers]=true&depth=2",
      "?joins[organisers][limit]=5",
    ]) {
      const { text } = await get(`/cafes${query}`);
      expect(text).toContain('"totalDocs":1');
      expect(text).not.toContain("organisers");
      expect(text).not.toContain("example.test");
    }
    for (const query of [
      "where[organisers.name][equals]=fellow",
      "where[organisers.email][contains]=fellow",
      `where[organisers][equals]=${users.fellow.id}`,
      "sort=organisers.name",
    ])
      expect((await get(`/cafes?${query}`)).status, query).not.toBe(200);
  });

  it("is forgotten when a café or user is deleted", async () => {
    await payload.delete({
      collection: "cafes",
      id: shared.id,
      overrideAccess: true,
    });
    expect((await findUser("fellow@example.test")).cafes).toEqual([other.id]);
  });
});

describe("a community manager", () => {
  it("sees everyone who organises something", async () => {
    const { body } = await get("/users?limit=0", "manager");
    expect(emails(body.docs)).toEqual(
      at("fellow", "linked", "manager", "nothing", "organiser", "stranger"),
    );
    expect(body.totalDocs).toBe(6);
    expect(body.docs[0].status).toBe("active");
  });

  it("can change organisers, but not their role or other managers", async () => {
    const path = `/users/${users.organiser.id}`;
    const data = { cafes: [other.id], role: "admin" };
    expect((await request("PATCH", path, "manager", data)).status).toBe(200);
    expect(await findUser("organiser@example.test")).toMatchObject({
      cafes: [other.id],
      role: "organiser",
    });
    for (const name of ["admin", "linked"])
      expect(
        (
          await request("PATCH", `/users/${users[name].id}`, "manager", {
            password: "x",
          })
        ).status,
      ).toBe(403);
    expect((await request("DELETE", path, "manager")).status).toBe(403);
  });
});

describe("inviting", () => {
  it("links an organiser, and tells them who sees their details", async () => {
    const { status } = await invite("manager", {
      cafes: [own.id],
      festivals: [festival.id],
    });
    expect(status).toBe(200);
    expect(await findUser(NEW.email)).toMatchObject({
      role: "organiser",
      cafes: [own.id],
      festivals: [festival.id],
      status: "invited",
    });
    const { text } = sendEmail.mock.lastCall![0];
    // First all of it in Dutch, then in English. Whoever invites them uses English here.
    const parts = text.split("\n\n---\n\n");
    expect(parts).toEqual([
      expect.stringMatching(
        /^Hallo [^]*als organisator van Repair Café Own en Festival\.[^]*Mede-organisatoren/,
      ),
      expect.stringMatching(
        /^Hi [^]*as organiser of Repair Café Own and Festival\.[^]*Fellow organisers/,
      ),
    ]);
    for (const part of parts) expect(part).toContain("/reset/");
  });

  it("works without a café or festival, but not for organisers", async () => {
    expect((await invite("organiser", {})).status).toBe(403);
    expect((await invite("manager", {})).status).toBe(200);
    expect((await findUser(NEW.email)).cafes).toEqual([]);
    expect(sendEmail.mock.lastCall![0].text).toContain(
      "as organiser of the website",
    );
  });

  it("lets organisers only invite for their own", async () => {
    for (const data of [
      { cafes: [other.id] },
      { cafes: [own.id, other.id] },
      { cafes: [own.id], festivals: [festival.id] },
      { cafes: [own.id], role: "community-manager" },
      { cafes: [own.id], role: "admin" },
    ])
      expect((await invite("organiser", data)).status).toBe(403);
    expect((await invite(undefined, { cafes: [own.id] })).status).toBe(403);
    expect(await findUser(NEW.email)).toBeUndefined();
    expect((await invite("organiser", { cafes: [own.id] })).status).toBe(200);
  });

  it("lets community managers only invite organisers", async () => {
    for (const role of ["admin", "community-manager", "assistant"])
      expect((await invite("manager", { role })).status).toBe(403);
  });

  it("refuses a café that doesn't exist", async () => {
    for (const cafes of [[999_999], ["x"], [own.id, 999_999]])
      expect((await invite("manager", { cafes })).status).toBe(400);
    expect(await findUser(NEW.email)).toBeUndefined();
  });

  it("adds to what someone who's already invited organises", async () => {
    await invite("manager", { cafes: [other.id] });
    const data = { cafes: [own.id], name: "Changed" };
    expect((await invite("organiser", data)).status).toBe(200);
    const { cafes, name } = await findUser(NEW.email);
    expect(cafes).toEqual([other.id, own.id]);
    expect(name).toBe("New");
  });

  it("keeps both when invited twice at the same time", async () => {
    await invite("manager", {});
    await Promise.all([
      invite("manager", { cafes: [own.id] }),
      invite("manager", { cafes: [shared.id], festivals: [festival.id] }),
    ]);
    const { cafes, festivals } = await findUser(NEW.email);
    expect((cafes as number[]).toSorted()).toEqual(
      [own.id, shared.id].toSorted(),
    );
    expect(festivals).toEqual([festival.id]);
  });

  it("adds to the account of someone who already uses it", async () => {
    const data = { email: "stranger@example.test", cafes: [own.id] };
    expect((await invite("organiser", data)).status).toBe(200);
    expect(await findUser(data.email)).toMatchObject({
      name: "stranger",
      cafes: [own.id],
      festivals: [festival.id],
      status: "active",
    });
    const [{ to, text }] = sendEmail.mock.lastCall!;
    expect(to).toBe(data.email);
    expect(text).toContain("organiser of Repair Café Own");
    expect(text).not.toContain("/reset/");
    // They stay logged in
    expect((await get("/users/me", "stranger")).body.user).toMatchObject({
      email: data.email,
    });

    sendEmail.mockClear();
    expect((await invite("organiser", data)).status).toBe(409);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("doesn't change someone with another role", async () => {
    await invite("admin", { role: "admin" });
    sendEmail.mockClear();
    for (const email of [NEW.email, ...at("admin", "linked")]) {
      const before = await findUser(email);
      for (const name of ["manager", "organiser"])
        expect((await invite(name, { email, cafes: [own.id] })).status).toBe(
          409,
        );
      expect(await findUser(email)).toEqual(before);
    }
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
