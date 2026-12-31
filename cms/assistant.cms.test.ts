// Checks what an assistant can do with its API key, against a real database. Run with `npm run test:cms`.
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
import { fromMarkdown } from "../scripts/cms/richText.mjs";
import type { Cafe, FaqBlock, Festival, Page, User } from "./payload-types";

const PASSWORD = "only-for-this-test";
const CONTACT = "contact-value";
const KEY = "00000000-0000-4000-8000-000000000001";

let payload: Payload;
let assistant: User;
let manager: User;
let cafe: Cafe;
let festival: Festival;
const as: Record<string, string> = { assistant: `users API-Key ${KEY}` };

const request = async (
  method: string,
  path: string,
  authorization?: string,
  data?: object,
) => {
  const response = await handleEndpoints({
    config,
    request: new Request(`http://localhost/api${path}`, {
      method,
      headers: {
        "Accept-Language": "en",
        ...(data && { "Content-Type": "application/json" }),
        ...(authorization && { Authorization: authorization }),
      },
      body: data && JSON.stringify(data),
    }),
  });
  const text = await response.text();
  return { status: response.status, text, body: JSON.parse(text) };
};

const ask = (method: string, path: string, data?: object) =>
  request(method, path, as.assistant, data);

const find = (draft: boolean) =>
  payload.findByID({
    collection: "cafes",
    id: cafe.id,
    draft,
    overrideAccess: true,
  });

const setKey = (id: number, authorization: string, apiKey: string | null) =>
  request("PATCH", `/users/${id}`, authorization, {
    apiKey,
    enableAPIKey: !!apiKey,
  });

const login = async (name: string) => {
  const { token } = await payload.login({
    collection: "users",
    data: { email: `${name}@example.test`, password: PASSWORD },
  });
  return `JWT ${token}`;
};

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
  await payload.delete({
    collection: "users",
    overrideAccess: true,
    where: {},
  });
  const users: User[] = [];
  // The first user always becomes an admin
  for (const [name, role] of [
    ["admin", "admin"],
    ["manager", "community-manager"],
    ["assistant", "assistant"],
  ] as const)
    users.push(
      await payload.create({
        collection: "users",
        overrideAccess: true,
        data: { name, email: `${name}@example.test`, password: PASSWORD, role },
      }),
    );
  [, manager, assistant] = users;
  as.admin = await login("admin");
  as.manager = await login("manager");
  expect((await setKey(assistant.id, as.admin, KEY)).status).toBe(200);
}, 60_000);

beforeEach(async () => {
  for (const collection of ["cafes", "festivals", "pages"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
  cafe = await payload.create({
    collection: "cafes",
    overrideAccess: true,
    data: {
      name: "Published",
      slug: "",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      closedDuring: { ramadan: true },
      internal: { requests: "request", notes: "note", contact: CONTACT },
      _status: "published",
    },
  });
  festival = await payload.create({
    collection: "festivals",
    overrideAccess: true,
    data: {
      name: "Festival",
      slug: "",
      dates: [{ date: "2027-05-01T12:00:00.000Z" }],
      startTime: "10:00",
      endTime: "12:00",
      location: "Park",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      _status: "draft",
      description: "Text",
    },
    draft: true,
  });
});

afterAll(() => payload?.destroy());

describe("reading", () => {
  it.each(["", "?draft=true", "?draft=true&locale=all&showHiddenFields=true"])(
    "gets everything except the contact persons%s",
    async (query) => {
      const list = await ask("GET", `/cafes${query}`);
      const one = await ask("GET", `/cafes/${cafe.id}${query}`);
      expect(list.body.docs[0].internal.notes).toBe("note");
      expect(one.body.internal).toEqual({ requests: "request", notes: "note" });
      expect(list.text + one.text).not.toContain(CONTACT);
    },
  );

  it("doesn't get them by selecting, filtering or sorting", async () => {
    const selected = await ask(
      "GET",
      "/cafes?draft=true&select[internal][contact]=true",
    );
    expect(selected.text).not.toContain(CONTACT);
    for (const draft of ["", "&draft=true"])
      for (const query of [
        `where[internal.contact][contains]=${CONTACT}`,
        "sort=internal.contact",
      ])
        expect(
          (await ask("GET", `/cafes?${query}${draft}`)).status,
          query,
        ).toBe(400);
    expect((await ask("GET", "/cafes/versions")).status).toBe(403);
  });

  it("sees drafts and whether something is on the website", async () => {
    const { body } = await ask("GET", "/festivals?draft=true");
    expect(body.totalDocs).toBe(1);
    const found = await ask("GET", `/cafes/${cafe.id}?draft=true`);
    expect(found.body.websiteStatus).toBe("Yes");
  });

  it("doesn't see other users or redirects", async () => {
    const { body } = await ask("GET", "/users");
    expect(body.docs.map(({ id }: User) => id)).toEqual([assistant.id]);
    expect((await ask("GET", "/redirects")).status).toBe(403);
  });

  it("doesn't see who organises something", async () => {
    await payload.update({
      collection: "users",
      id: manager.id,
      overrideAccess: true,
      data: { cafes: [cafe.id] },
    });
    const { status, text } = await ask(
      "GET",
      `/cafes/${cafe.id}?draft=true&depth=2`,
    );
    expect(status).toBe(200);
    expect(text).not.toContain("organisers");
    expect(text).not.toContain("example.test");
  });
});

describe("saving a draft", () => {
  it("keeps the website and the contact persons as they are", async () => {
    const { status, text } = await ask(
      "PATCH",
      `/cafes/${cafe.id}?draft=true`,
      {
        name: "Changed",
        internal: { notes: "changed", contact: "overwritten" },
        closedDuring: { summerHolidays: true },
      },
    );
    expect(status).toBe(200);
    expect(text).not.toContain(CONTACT);

    expect(await find(false)).toMatchObject({
      name: "Published",
      _status: "published",
    });
    const changed = {
      name: "Changed",
      internal: { requests: "request", notes: "changed", contact: CONTACT },
      closedDuring: { ramadan: true, summerHolidays: true },
    };
    expect(await find(true)).toMatchObject({ ...changed, _status: "draft" });

    const published = await request("PATCH", `/cafes/${cafe.id}`, as.manager, {
      _status: "published",
    });
    expect(published.status).toBe(200);
    expect(await find(false)).toMatchObject({
      ...changed,
      _status: "published",
    });
  });

  it("works for new ones and for festivals", async () => {
    const created = await ask("POST", "/cafes?draft=true", {
      name: "New",
      internal: { contact: "someone" },
    });
    expect(created.status).toBe(201);
    expect(created.body.doc._status).toBe("draft");
    const saved = await payload.findByID({
      collection: "cafes",
      id: created.body.doc.id,
      draft: true,
      overrideAccess: true,
    });
    expect(saved.internal?.contact).toBeFalsy();

    const path = `/festivals/${festival.id}`;
    const data = { location: "Square" };
    expect((await ask("PATCH", `${path}?draft=true`, data)).status).toBe(200);
    expect((await ask("PATCH", path, data)).status).toBe(403);
  });

  it("adds a question to a page in both languages", async () => {
    const getAnswer = (text: string) =>
      fromMarkdown(text) as FaqBlock["items"][number]["answer"];
    const path = "/pages/ID?draft=true&depth=0&fallback-locale=none&locale=";
    const { id } = await payload.create({
      collection: "pages",
      locale: "nl",
      draft: true,
      overrideAccess: true,
      data: {
        title: "Titel",
        description: "Tekst",
        slug: "page",
        generateSlug: false,
        content: [
          {
            blockType: "faq",
            items: [{ question: "Een?", answer: getAnswer("Antwoord") }],
          },
        ],
        _status: "draft",
      },
    });
    const getPage = async (locale: string): Promise<Page> =>
      (await ask("GET", path.replace("ID", String(id)) + locale)).body;
    const getItems = ({ content }: Page) => (content[0] as FaqBlock).items;
    const save = async (locale: string, data: Partial<Page>) =>
      expect(
        (await ask("PATCH", path.replace("ID", String(id)) + locale, data))
          .status,
      ).toBe(200);

    const english = await getPage("en");
    Object.assign(getItems(english)[0], {
      question: "One?",
      answer: getAnswer("Answer"),
    });
    await save("en", {
      title: "Title",
      description: "Text",
      content: english.content,
    });
    const publish = () =>
      request("PATCH", `/pages/${id}`, as.manager, { _status: "published" });
    expect((await publish()).status).toBe(200);

    const before = { nl: await getPage("nl"), en: await getPage("en") };
    const dutch = structuredClone(before.nl);
    getItems(dutch).unshift({
      question: "Nieuw?",
      answer: getAnswer("**Ja**, zie [hier](https://example.org)"),
    });
    await save("nl", { content: dutch.content });

    // The new row is there in the other language too, with an id and without texts
    const translation = await getPage("en");
    const [added, ...others] = getItems(translation);
    expect(added).toEqual({ id: expect.any(String) });
    expect(others).toEqual(getItems(before.en));
    Object.assign(added, { question: "New?", answer: getAnswer("Yes") });
    await save("en", { content: translation.content });

    const [first, ...rest] = getItems(await getPage("nl"));
    expect(first).toEqual({ ...getItems(dutch)[0], id: added.id });
    expect(rest).toEqual(getItems(before.nl));
    expect(getItems(await getPage("en"))).toEqual(getItems(translation));
    const published = await payload.findByID({
      collection: "pages",
      id,
      overrideAccess: true,
    });
    expect(getItems(published)).toHaveLength(1);

    // Drafts aren't validated completely, this is
    expect((await publish()).status).toBe(200);
  });

  it("still checks what's filled in", async () => {
    const { status } = await ask("PATCH", `/cafes/${cafe.id}?draft=true`, {
      openingTimes: [{ rrule: "FREQ=MONHLY;BYDAY=WE" }],
    });
    expect(status).toBe(400);
  });
});

describe("what's on the website", () => {
  it.each([
    ["", { name: "x" }],
    ["", { _status: "published" }],
    ["", { _status: "draft" }],
    ["?draft=false", { name: "x" }],
    ["?draft=true", { _status: "published" }],
    ["?draft=true&publishAllLocales=true", { name: "x" }],
    ["?draft=true&publishSpecificLocale=nl", { name: "x" }],
    ["?draft=true&unpublishAllLocales=true", {}],
  ])("can't be changed with %s %j", async (query, data) => {
    const { status } = await ask("PATCH", `/cafes/${cafe.id}${query}`, data);
    expect(status).toBe(403);
    const now = await find(false);
    expect(now).toMatchObject({ name: "Published", _status: "published" });
  });

  it("can't be changed in other ways", async () => {
    const { docs } = await payload.findVersions({
      collection: "cafes",
      overrideAccess: true,
    });
    const where = `where[id][equals]=${cafe.id}`;
    for (const [method, path, data] of [
      ["POST", "/cafes", { name: "x", _status: "published" }],
      ["POST", "/cafes", { name: "x" }],
      ["PATCH", `/cafes?draft=true&${where}`, { name: "x" }],
      ["DELETE", `/cafes/${cafe.id}`],
      ["DELETE", `/cafes?${where}`],
      ["POST", `/cafes/${cafe.id}/duplicate`],
      ["POST", `/cafes/versions/${docs[0].id}`],
      ["POST", `/cafes/versions/${docs[0].id}?draft=true`],
    ] as [string, string, object?][])
      expect((await ask(method, path, data)).status, `${method} ${path}`).toBe(
        403,
      );
    expect(await payload.count({ collection: "cafes" })).toEqual({
      totalDocs: 1,
    });
    expect(await find(true)).toMatchObject({ name: "Published" });
  });

  it("can still be changed by a community manager", async () => {
    const { status } = await request("PATCH", `/cafes/${cafe.id}`, as.manager, {
      name: "By manager",
      _status: "published",
    });
    expect(status).toBe(200);
    expect(await find(false)).toMatchObject({ name: "By manager" });
  });
});

describe("the account", () => {
  it("can't be changed by the assistant", async () => {
    for (const data of [{ role: "admin" }, { password: "x" }, { apiKey: "x" }])
      expect((await ask("PATCH", `/users/${assistant.id}`, data)).status).toBe(
        403,
      );
  });

  it("never shows its key", async () => {
    const { text } = await request(
      "GET",
      `/users/${assistant.id}?showHiddenFields=true`,
      as.admin,
    );
    expect(text).not.toContain(KEY);
    expect(text).toContain('"hasAPIKey":true');
  });

  it("is the only kind that can have a key", async () => {
    const key = "00000000-0000-4000-8000-000000000002";
    await setKey(manager.id, as.manager, key);
    await setKey(manager.id, as.admin, key);
    // A visitor also gets a list, but without the internal fields
    const { body } = await request("GET", "/cafes", `users API-Key ${key}`);
    expect(body.docs[0].internal).toBeUndefined();
  });

  it("loses its key when it's revoked or gets another role", async () => {
    const hasAccess = async () =>
      (await ask("GET", "/users/me")).body.user !== null;
    expect(await hasAccess()).toBe(true);
    await setKey(assistant.id, as.admin, null);
    expect(await hasAccess()).toBe(false);

    await setKey(assistant.id, as.admin, KEY);
    expect(await hasAccess()).toBe(true);
    const setRole = (role: string) =>
      request("PATCH", `/users/${assistant.id}`, as.admin, { role });
    await setRole("community-manager");
    expect(await hasAccess()).toBe(false);
    await setRole("assistant");
    expect(await hasAccess()).toBe(false);
    await setKey(assistant.id, as.admin, KEY);
  });

  it("loses its key when it's invited again with another role", async () => {
    const sendEmail = vi.spyOn(payload, "sendEmail").mockResolvedValue({});
    const email = "pending@example.test";
    const key = "00000000-0000-4000-8000-000000000003";
    const invite = () =>
      request("POST", "/users/invite", as.admin, {
        name: "Pending",
        email,
        role: "community-manager",
      });
    const getUser = async () =>
      (await request("GET", "/users/me", `users API-Key ${key}`)).body.user;
    expect((await invite()).status).toBe(200);
    const { docs } = await payload.find({
      collection: "users",
      where: { email: { equals: email } },
    });
    await request("PATCH", `/users/${docs[0].id}`, as.admin, {
      role: "assistant",
    });
    await setKey(docs[0].id, as.admin, key);
    expect((await getUser()).role).toBe("assistant");

    expect((await invite()).status).toBe(200);
    expect(await getUser()).toBeNull();
    sendEmail.mockRestore();
  });

  it("is made without sending an email", async () => {
    const sendEmail = vi.spyOn(payload, "sendEmail");
    const data = {
      name: "Second",
      email: "second@example.test",
      role: "assistant",
    };
    const invite = () => request("POST", "/users/invite", as.admin, data);
    expect((await invite()).status).toBe(200);
    expect((await invite()).status).toBe(409);
    expect(sendEmail).not.toHaveBeenCalled();
    sendEmail.mockRestore();
    const { docs } = await payload.find({
      collection: "users",
      where: { email: { equals: data.email } },
    });
    expect(docs[0]).toMatchObject({ role: "assistant", status: "active" });
  });
});
