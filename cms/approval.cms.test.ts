// Checks what organisers can change, and submitting for approval, against a real database. Run with
// `npm run test:cms`.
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
const MESSAGE = "The opening times are missing.\nCan you add <those>?";
const KEY = "00000000-0000-4000-8000-000000000004";

let payload: Payload;
const sendEmail = vi.fn();
const users: Record<string, User> = {};
const as: Record<string, string> = {};
let published: Cafe;
let hidden: Cafe;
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
        ...(name && { Authorization: as[name] }),
      },
      body: data && JSON.stringify(data),
    }),
  });
  const text = await response.text();
  return { status: response.status, text, body: JSON.parse(text) };
};

const save = (name: string, data: object = {}, query = "", id = published.id) =>
  request("PATCH", `/cafes/${id}?draft=true${query}`, name, data);
const submit = (name = "organiser", data: object = {}, id = published.id) =>
  save(name, data, "&approval=submit", id);
const sendBack = (name = "manager", approvalMessage: unknown = MESSAGE) =>
  save(name, { approvalMessage }, "&approval=send-back");
const publish = (name = "manager", data: object = {}, id = published.id) =>
  request("PATCH", `/cafes/${id}`, name, { ...data, _status: "published" });

const find = (draft: boolean, id = published.id, locale = "nl") =>
  payload.findByID({
    collection: "cafes",
    id,
    draft,
    locale: locale as "nl",
    overrideAccess: true,
  });

const getSent = () =>
  sendEmail.mock.calls
    .map(([email]) => email)
    .sort((a, b) => a.to.localeCompare(b.to));
const getRecipients = () => getSent().map(({ to }) => to.split("@")[0]);

const COMPLETE = {
  slug: "",
  address: "Main street 1",
  city: "Amsterdam",
  district: "Centrum",
  latitude: 52.37,
  longitude: 4.88,
  openingTimes: [
    { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
  ],
} as const;

const createCafe = (name: string, _status: "draft" | "published") =>
  payload.create({
    collection: "cafes",
    overrideAccess: true,
    draft: _status === "draft",
    data: {
      ...COMPLETE,
      openingTimes: [...COMPLETE.openingTimes],
      name,
      internal: { requests: SECRET, notes: SECRET, contact: SECRET },
      _status,
    },
  });

const PEOPLE: [string, Role][] = [
  // The first user always becomes an admin
  ["admin", "admin"],
  ["manager", "community-manager"],
  ["second", "community-manager"],
  ["organiser", "organiser"],
  ["fellow", "organiser"],
  ["stranger", "organiser"],
  ["invited", "organiser"],
  ["assistant", "assistant"],
];

const setUser = (name: string, data: Partial<User>) =>
  payload.update({
    collection: "users",
    id: users[name].id,
    overrideAccess: true,
    data,
  });

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
  payload.sendEmail = sendEmail;
  await payload.delete({
    collection: "users",
    overrideAccess: true,
    where: {},
  });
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
    as[name] = `JWT ${token}`;
  }
  await setUser("assistant", { apiKey: KEY, enableAPIKey: true });
  as.assistant = `users API-Key ${KEY}`;
}, 60_000);

beforeEach(async () => {
  for (const collection of ["cafes", "festivals"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
  published = await createCafe("Published", "published");
  hidden = await createCafe("Hidden", "draft");
  other = await createCafe("Other", "published");
  festival = await payload.create({
    collection: "festivals",
    overrideAccess: true,
    draft: true,
    data: { name: "Festival", slug: "", _status: "draft" } as Festival,
  });
  const own = { cafes: [published.id, hidden.id], festivals: [festival.id] };
  await setUser("organiser", own);
  await setUser("fellow", own);
  await setUser("stranger", { cafes: [other.id], festivals: [] });
  await setUser("invited", {
    cafes: [published.id],
    invitedUntil: "2999-01-01T00:00:00.000Z",
  });
  sendEmail.mockReset();
}, 60_000);

afterAll(() => payload?.destroy());

describe("an organiser", () => {
  it("saves drafts of their own, without changing the website", async () => {
    const { status, text } = await save("organiser", { name: "Changed" });
    expect(status).toBe(200);
    expect(text).not.toContain(SECRET);
    expect(await find(false)).toMatchObject({ name: "Published" });
    expect(await find(true)).toMatchObject({
      name: "Changed",
      _status: "draft",
      approval: null,
    });
    const { status: festivalStatus } = await request(
      "PATCH",
      `/festivals/${festival.id}?draft=true`,
      "organiser",
      { location: "Park" },
    );
    expect(festivalStatus).toBe(200);
    expect(getSent()).toEqual([]);
  });

  it("can't wipe or change the internal fields", async () => {
    const internal = { requests: SECRET, notes: SECRET, contact: SECRET };
    for (const data of [
      { name: "Without" },
      { internal: null },
      { internal: {} },
      { internal: { requests: "x", notes: null, contact: "x" } },
    ]) {
      expect((await save("organiser", data)).status).toBe(200);
      expect((await find(true)).internal).toEqual(internal);
    }
    await submit();
    await publish();
    expect((await find(false)).internal).toEqual(internal);
  });

  it("can't confirm the information themselves", async () => {
    await save("organiser", { verified: true });
    expect((await find(true)).verified).toBe(false);
  });

  it.each([
    ["", { name: "x" }],
    ["", { _status: "published" }],
    ["", { _status: "draft" }],
    ["?draft=true", { _status: "published" }],
    ["?draft=true&publishAllLocales=true", { name: "x" }],
    ["?draft=true&publishSpecificLocale=nl", { name: "x" }],
    ["?draft=true&unpublishAllLocales=true", {}],
    ["?approval=submit", { name: "x" }],
  ])("can't publish or unpublish with %s %j", async (query, data) => {
    const path = `/cafes/${published.id}${query}`;
    expect((await request("PATCH", path, "organiser", data)).status).toBe(403);
    expect(await find(false)).toMatchObject({
      name: "Published",
      _status: "published",
    });
    expect((await find(true)).name).toBe("Published");
  });

  it("can't publish, unpublish or delete in other ways", async () => {
    const { docs } = await payload.findVersions({
      collection: "cafes",
      overrideAccess: true,
      where: { parent: { equals: published.id } },
    });
    const where = `where[id][equals]=${published.id}`;
    for (const [method, path, data] of [
      ["POST", "/cafes", { name: "x", _status: "published" }],
      ["POST", "/cafes", { name: "x" }],
      ["POST", "/cafes?draft=true", { name: "x", _status: "published" }],
      ["PATCH", `/cafes?${where}`, { _status: "draft" }],
      ["PATCH", `/cafes?${where}`, { _status: "published" }],
      ["DELETE", `/cafes/${published.id}`],
      ["DELETE", `/cafes?${where}`],
      ["POST", `/cafes/versions/${docs[0].id}`],
      ["POST", `/cafes/versions/${docs[0].id}?draft=true`],
      ["GET", "/cafes/versions"],
      ["GET", `/cafes/versions/${docs[0].id}`],
    ] as [string, string, object?][]) {
      const { status, text } = await request(method, path, "organiser", data);
      expect(status, `${method} ${path}`).toBe(403);
      expect(text).not.toContain(SECRET);
    }
    expect(await payload.count({ collection: "cafes" })).toEqual({
      totalDocs: 3,
    });
  });

  it("can't change someone else's", async () => {
    for (const query of ["", "&approval=submit"])
      expect(
        (await save("organiser", { name: "x" }, query, other.id)).status,
      ).toBe(403);
    const { body } = await request(
      "PATCH",
      `/cafes?draft=true&where[id][equals]=${other.id}`,
      "organiser",
      { name: "x" },
    );
    expect(body.docs).toEqual([]);
    expect((await find(true, other.id)).name).toBe("Other");
    expect((await save("stranger", { name: "x" })).status).toBe(403);
  });

  it("can't change the status or message directly", async () => {
    for (const name of ["organiser", "manager", "admin", "assistant"]) {
      const data = { approval: "submitted", approvalMessage: "x" };
      expect((await save(name, data)).status).toBe(200);
      expect(await find(true)).toMatchObject({
        approval: null,
        approvalMessage: null,
      });
    }
    await submit();
    await sendBack();
    await save("organiser", { approval: null, approvalMessage: "x" });
    expect(await find(true)).toMatchObject({
      approval: "sent-back",
      approvalMessage: MESSAGE,
    });
  });
});

describe("adding something", () => {
  it("links the organiser to it", async () => {
    for (const collection of ["cafes", "festivals"] as const) {
      const { status, body } = await request(
        "POST",
        `/${collection}?draft=true`,
        "stranger",
        { name: "New", internal: { notes: "x" }, organisers: [] },
      );
      expect(status).toBe(201);
      expect(body.doc._status).toBe("draft");
      const { id } = body.doc;
      const { status: canSave } = await request(
        "PATCH",
        `/${collection}/${id}?draft=true`,
        "stranger",
        { name: "Changed" },
      );
      expect(canSave).toBe(200);
      const user = await payload.findByID({
        collection: "users",
        id: users.stranger.id,
        depth: 0,
        overrideAccess: true,
      });
      expect(user[collection]).toContain(id);
      // Keeps what they already had
      expect(user.cafes).toContain(other.id);
    }
    const { docs } = await payload.find({
      collection: "cafes",
      draft: true,
      overrideAccess: true,
      where: { name: { equals: "Changed" } },
    });
    expect(docs[0].internal?.notes).toBeFalsy();
  });

  it("can be submitted right away", async () => {
    const { body } = await request(
      "POST",
      "/cafes?draft=true&approval=submit",
      "stranger",
      { ...COMPLETE, name: "New" },
    );
    expect((await find(true, body.doc.id)).approval).toBe("submitted");
    expect(getRecipients()).toEqual(["manager", "second"]);
  });

  it("doesn't link others, or by hand", async () => {
    await request("POST", "/cafes?draft=true", "manager", { name: "New" });
    await request("PATCH", `/users/${users.stranger.id}`, "stranger", {
      cafes: [other.id, published.id],
    });
    for (const [name, cafes] of [
      ["manager", []],
      ["stranger", [other.id]],
    ] as const) {
      const user = await payload.findByID({
        collection: "users",
        id: users[name].id,
        depth: 0,
        overrideAccess: true,
      });
      expect(user.cafes ?? []).toEqual(cafes);
    }
    expect(
      (await request("POST", "/cafes?draft=true", undefined, { name: "x" }))
        .status,
    ).toBe(403);
  });

  it("copies one as a draft, without the internal fields or status", async () => {
    await submit();
    const { status, body } = await request(
      "POST",
      `/cafes/${published.id}/duplicate`,
      "organiser",
      { _status: "draft" },
    );
    expect(status).toBe(200);
    const copy = await find(true, body.doc.id);
    expect(copy).toMatchObject({ _status: "draft", approval: null });
    expect(JSON.stringify(copy)).not.toContain(SECRET);
    // Not of someone else's
    const { status: refused } = await request(
      "POST",
      `/cafes/${hidden.id}/duplicate`,
      "stranger",
      { _status: "draft" },
    );
    expect(refused).toBe(403);
  });
});

describe("submitting", () => {
  it("saves the draft and emails all community managers once", async () => {
    expect((await submit("organiser", { name: "Changed" })).status).toBe(200);
    expect(await find(true)).toMatchObject({
      name: "Changed",
      approval: "submitted",
    });
    expect((await find(false)).approval).toBeNull();
    const [email, second] = getSent();
    expect(email).toMatchObject({
      to: "manager@example.test",
      replyTo: "organiser@example.test",
      subject: "Ter goedkeuring / For approval: Repair Café Changed",
    });
    expect(second.to).toBe("second@example.test");
    expect(email.text).toContain(
      "organiser heeft wijzigingen aan Repair Café Changed ingediend",
    );
    expect(email.text).toContain("submitted changes to Repair Café Changed");
    expect(email.text).toContain(`/admin/collections/cafes/${published.id}`);

    // Still waiting, so they don't need another one
    sendEmail.mockClear();
    await save("organiser", { name: "Changed again" });
    await submit();
    await save("manager", { name: "By manager" });
    expect((await find(true)).approval).toBe("submitted");
    expect(getSent()).toEqual([]);
  });

  it("doesn't call something new a change", async () => {
    await submit("organiser", {}, hidden.id);
    expect(getSent()[0].text).toContain("submitted Repair Café Hidden for");
    sendEmail.mockClear();
    await publish("manager", {}, hidden.id);
    expect(getSent()[0].text).toContain("published Repair Café Hidden:");
    // From then on it is
    await submit("organiser", { name: "Shown" }, hidden.id);
    sendEmail.mockClear();
    await publish("manager", {}, hidden.id);
    expect(getSent()[0].text).toContain("the changes to Repair Café Shown:");
  });

  it("emails the admins when there are no community managers", async () => {
    const roles = [users.manager, users.second];
    for (const { name } of roles) await setUser(name, { role: "admin" });
    await submit();
    expect(getRecipients()).toEqual(["admin", "manager", "second"]);
    for (const { name } of roles)
      await setUser(name, { role: "community-manager" });
  });

  it("needs everything that's required for publishing", async () => {
    const { status, body } = await request(
      "POST",
      "/cafes?draft=true&approval=submit",
      "organiser",
      { name: "New" },
    );
    expect(status).toBe(400);
    const { errors } = body.errors[0].data;
    expect(errors.map(({ path }: { path: string }) => path).sort()).toEqual([
      "address",
      "district",
      "latitude",
      "longitude",
      "openingTimes",
    ]);
    expect((await submit("organiser", { address: "" })).status).toBe(400);
    const { status: festivalStatus } = await request(
      "PATCH",
      `/festivals/${festival.id}?draft=true&approval=submit`,
      "organiser",
      {},
    );
    expect(festivalStatus).toBe(400);
    expect(getSent()).toEqual([]);
    // Saving it doesn't
    expect((await save("organiser", { address: "" })).status).toBe(200);
  });

  it("needs texts in both languages, or in none", async () => {
    const { status, text } = await submit("organiser", { doRepair: "Fietsen" });
    expect(status).toBe(400);
    expect(text).toContain("English translation is missing");
    // That skips the other language, but is only for publishing
    const query = "&approval=submit&publishSpecificLocale=nl";
    expect(
      (await save("organiser", { doRepair: "Fietsen" }, query)).status,
    ).toBe(403);
    expect((await find(true)).approval).toBeNull();
    expect(getSent()).toEqual([]);

    const inEnglish = "&approval=submit&locale=en";
    await save("organiser", { doRepair: "Fietsen" });
    expect(
      (await save("organiser", { doRepair: "Bicycles" }, inEnglish)).status,
    ).toBe(200);
    expect((await find(true)).approval).toBe("submitted");
    expect((await publish("manager", {})).status).toBe(200);
  });

  it("is only for organisers, and one at a time", async () => {
    for (const name of ["manager", "admin", "assistant"])
      expect((await submit(name)).status).toBe(403);
    const bulk = await request(
      "PATCH",
      `/cafes?draft=true&approval=submit&where[id][equals]=${published.id}`,
      "organiser",
      {},
    );
    expect(bulk.status).toBe(400);
    expect((await save("organiser", {}, "&approval=x")).status).toBe(400);
    expect((await find(true)).approval).toBeNull();
  });

  it("still works when an email can't be sent", async () => {
    sendEmail.mockRejectedValue(new Error("No email"));
    expect((await submit()).status).toBe(200);
    expect((await find(true)).approval).toBe("submitted");
  });
});

describe("sending back", () => {
  beforeEach(async () => {
    await submit("organiser", { name: "Changed" });
    sendEmail.mockClear();
  });

  it("emails the message to the organisers, who can reply", async () => {
    expect((await sendBack()).status).toBe(200);
    expect(await find(true)).toMatchObject({
      name: "Changed",
      approval: "sent-back",
      approvalMessage: MESSAGE,
    });
    expect((await find(false)).name).toBe("Published");
    // Not who's only invited
    expect(getRecipients()).toEqual(["fellow", "organiser"]);
    const [email] = getSent();
    expect(email.replyTo).toBe("manager@example.test");
    // First all of it in Dutch, then in English
    const parts = email.text.split("\n\n---\n\n");
    expect(parts).toEqual([
      expect.stringMatching(
        /^Hallo [^]*nog niet goedgekeurd[^]*Heb je een vraag/,
      ),
      expect.stringMatching(
        /^Hi [^]*didn't approve the changes to[^]*Do you have/,
      ),
    ]);
    for (const part of parts) expect(part).toContain(MESSAGE);
    expect(email.html).toContain("missing.<br>Can you add &lt;those&gt;?");
  });

  it("replaces the message the next time", async () => {
    await sendBack();
    await submit();
    expect(await find(true)).toMatchObject({
      approval: "submitted",
      approvalMessage: MESSAGE,
    });
    await sendBack("admin", "Another");
    expect((await find(true)).approvalMessage).toBe("Another");
  });

  it("needs a message, and something that's waiting", async () => {
    for (const message of [undefined, "", "  ", 5, "x".repeat(2001)])
      expect((await sendBack("manager", message ?? null)).status).toBe(400);
    expect((await sendBack()).status).toBe(200);
    expect((await sendBack()).status).toBe(409);
  });

  it("isn't for organisers or an assistant", async () => {
    for (const name of ["organiser", "assistant"])
      expect((await sendBack(name)).status).toBe(403);
    expect((await find(true)).approval).toBe("submitted");
  });

  it("only shows the message to managers and their organisers", async () => {
    await sendBack();
    for (const [name, isVisible] of [
      ["admin", true],
      ["manager", true],
      ["organiser", true],
      ["fellow", true],
      ["stranger", false],
      ["assistant", false],
      [undefined, false],
    ] as const) {
      const texts = [];
      for (const query of [
        "",
        "&locale=all&showHiddenFields=true",
        "&select[approvalMessage]=true",
      ])
        for (const path of ["/cafes", `/cafes/${published.id}`])
          texts.push(
            (await request("GET", `${path}?draft=true${query}`, name)).text,
          );
      expect(texts.join().includes("opening times are"), name).toBe(isVisible);
      // The stranger does get the empty one of their own
      if (!isVisible && name !== "stranger")
        expect(texts.join(), name).not.toContain('"approvalMessage"');
    }
    for (const name of ["assistant", undefined])
      for (const query of [
        "where[approvalMessage][contains]=opening",
        "where[approval][equals]=sent-back",
        "sort=approvalMessage",
      ])
        expect(
          (await request("GET", `/cafes?draft=true&${query}`, name)).status,
        ).toBe(400);
    const { body } = await request(
      "GET",
      "/cafes?draft=true&where[approval][equals]=sent-back",
      "stranger",
    );
    expect(body.docs).toEqual([]);
  });
});

describe("approving", () => {
  it("publishes, clears the status and message, and emails", async () => {
    await submit("organiser", { name: "Changed" });
    await sendBack();
    await submit();
    sendEmail.mockClear();
    expect((await publish("manager", { verified: true })).status).toBe(200);
    for (const draft of [true, false])
      expect(await find(draft)).toMatchObject({
        name: "Changed",
        _status: "published",
        verified: true,
        approval: null,
        approvalMessage: null,
      });
    expect(getRecipients()).toEqual(["fellow", "organiser"]);
    const [email] = getSent();
    expect(email.subject).toBe("Goedgekeurd / Approved: Repair Café Changed");
    expect(email.text).toContain(`http://localhost/cafe/${published.slug}`);
  });

  it("works for several at once, and for hidden ones", async () => {
    await submit();
    await submit("organiser", {}, hidden.id);
    sendEmail.mockClear();
    const ids = [published.id, hidden.id, other.id];
    await submit("organiser", { name: "Changed" });
    const { body } = await request(
      "PATCH",
      // Like the button of the table does
      `/cafes?draft=true&where[id][in]=${ids}`,
      "manager",
      { _status: "published" },
    );
    expect(body.errors).toEqual([]);
    expect((await find(false, hidden.id))._status).toBe("published");
    // Not for the one that wasn't submitted, or didn't change anything
    expect(
      getSent()
        .map(({ subject }) => subject)
        .sort(),
    ).toEqual([
      "Goedgekeurd / Approved: Repair Café Changed",
      "Goedgekeurd / Approved: Repair Café Changed",
      "Goedgekeurd / Approved: Repair Café Hidden",
      "Goedgekeurd / Approved: Repair Café Hidden",
    ]);
  });

  it("isn't the same as publishing something that wasn't submitted", async () => {
    await save("organiser", { name: "Changed" });
    await publish();
    await submit();
    await sendBack();
    sendEmail.mockClear();
    await publish();
    expect(getSent()).toEqual([]);
    expect((await find(true)).approval).toBeNull();
  });

  it("keeps the status when unpublishing or restoring", async () => {
    await submit("organiser", { name: "Changed" });
    await sendBack();
    const { docs } = await payload.findVersions({
      collection: "cafes",
      overrideAccess: true,
      sort: "createdAt",
      where: { parent: { equals: published.id } },
    });
    await submit();
    sendEmail.mockClear();
    const restore = (id: string | number, query = "") =>
      request("POST", `/cafes/versions/${id}${query}`, "manager");
    // The published one and the submitted one
    for (const { id } of docs.slice(0, 2)) {
      expect((await restore(id, "?draft=true")).status).toBe(200);
      expect(await find(true)).toMatchObject({
        approval: "submitted",
        approvalMessage: MESSAGE,
      });
    }
    await request("PATCH", `/cafes/${published.id}`, "manager", {
      _status: "draft",
    });
    expect((await find(true)).approval).toBe("submitted");
    expect(getSent()).toEqual([]);
  });
});

describe("going back to what's published", () => {
  const revert = (name?: string, id = published.id) =>
    request("POST", `/cafes/${id}/revert-to-published`, name);

  it("rejects the changes in both languages, without an email", async () => {
    const texts = { nl: "Kleding", en: "Clothing" };
    for (const locale of ["nl", "en"] as const)
      await payload.update({
        collection: "cafes",
        id: published.id,
        locale,
        overrideAccess: true,
        draft: true,
        data: { doRepair: texts[locale] },
      });
    expect((await publish()).status).toBe(200);
    const before = await find(false);
    // Also a text that's empty on the website
    const changes = {
      name: "Rejected",
      doRepair: "Rejected",
      moreInfo: "Rejected",
      openingTimes: [],
      closedDuring: { ramadan: true },
    };
    await save("organiser", changes);
    await save("organiser", changes, "&locale=en");
    await submit("organiser", { openingTimes: before.openingTimes });
    sendEmail.mockClear();

    expect((await revert("manager")).status).toBe(200);
    for (const draft of [true, false])
      for (const locale of ["nl", "en"] as const)
        expect(await find(draft, published.id, locale)).toMatchObject({
          name: "Published",
          doRepair: texts[locale],
          moreInfo: null,
          openingTimes: before.openingTimes,
          closedDuring: { ramadan: false },
          internal: { contact: SECRET },
          approval: null,
          _status: "published",
        });
    expect(getSent()).toEqual([]);
  });

  it("is only for managers, and only for what's published", async () => {
    await save("organiser", { name: "Changed" });
    for (const name of ["organiser", "assistant", undefined])
      expect((await revert(name)).status).toBe(403);
    expect((await find(true)).name).toBe("Changed");
    expect((await revert("manager", hidden.id)).status).toBe(404);
  });
});

describe("seeing what changed", () => {
  const getLocation = async (name?: string, id = published.id) => {
    const response = await handleEndpoints({
      config,
      request: new Request(`http://localhost/api/cafes/${id}/changes`, {
        headers: name ? { Authorization: as[name] } : {},
      }),
    });
    return [response.status, response.headers.get("Location")] as const;
  };

  it("compares the latest draft with what's on the website", async () => {
    await save("organiser", { name: "First" });
    await submit("organiser", { name: "Second" });
    const [status, location] = await getLocation("manager");
    expect(status).toBe(302);
    const [, id, to, from] = location!.match(
      /^\/admin\/collections\/cafes\/(\d+)\/versions\/(\d+)\?versionFrom=(\d+)$/,
    )!;
    expect(Number(id)).toBe(published.id);
    const getName = async (id: string) =>
      (
        await payload.findVersionByID({
          collection: "cafes",
          id,
          overrideAccess: true,
        })
      ).version.name;
    expect(await getName(to)).toBe("Second");
    expect(await getName(from)).toBe("Published");
  });

  it("is only for managers, and only for what was published", async () => {
    for (const name of [undefined, "organiser", "assistant"])
      expect((await getLocation(name))[0]).toBe(403);
    expect((await getLocation("manager", hidden.id))[0]).toBe(404);
  });
});

describe("the helpers of the form", () => {
  it("work for organisers, not for visitors", async () => {
    for (const [name, status] of [
      ["organiser", 200],
      [undefined, 403],
    ] as const)
      expect(
        (await request("GET", "/cafes/check-rrule?rrule=FREQ=WEEKLY", name))
          .status,
      ).toBe(status);
  });

  it("only tell organisers about the drafts of their own", async () => {
    await payload.update({
      collection: "cafes",
      id: published.id,
      overrideAccess: true,
      draft: true,
      data: { doRepair: "Concept" },
    });
    const get = async (name: string) =>
      (await request("GET", `/cafes/${published.id}`, name)).body;
    expect(await get("organiser")).toMatchObject({
      translations: { doRepair: { nl: "Concept" } },
      websiteStatus: "Yes",
    });
    const theirs = await get("stranger");
    expect(theirs.name).toBe("Published");
    expect(theirs.translations).toBeUndefined();
    expect(theirs.websiteStatus).toBeUndefined();
  });
});

describe("adding one with a name that's taken", () => {
  const add = async (name?: string) => {
    const { status, body } = await request(
      "POST",
      "/cafes?draft=true",
      name,
      // The same slug
      { name: "published!" },
    );
    return { status, errors: body.errors };
  };

  it("tells organisers to ask for access", async () => {
    const { status, errors } = await add("organiser");
    expect(status).toBe(400);
    expect(errors[0].message).toContain("ask a community manager");
    expect(errors[0].data.errors[0].path).toBe("name");
  });

  it("tells community managers it's the name or slug", async () => {
    const { errors } = await add("manager");
    expect(errors[0].message).toBe(
      "There's already a Repair Café with this name or slug.",
    );
  });
});
