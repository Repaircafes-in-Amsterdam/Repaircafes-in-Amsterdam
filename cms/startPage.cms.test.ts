// Checks what the start page of the admin shows, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, type Payload } from "payload";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { OrganisedCollection } from "./pagePaths";
import type { Cafe, User } from "./payload-types";
import type { Role } from "./roles";
import { getOwnItems, getWaiting, getWithoutOrganiser } from "./startPage";

const today = Temporal.PlainDate.from("2027-01-04");
const FUTURE = "2027-01-17T12:00:00.000Z";
const PAST = "2027-01-03T12:00:00.000Z";

const TUESDAYS = [
  { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
];
const THURSDAYS = [
  { rrule: "FREQ=WEEKLY;BYDAY=TH", startTime: "19:00", endTime: "21:30" },
];
const LOCATION = {
  address: "Main street 1",
  city: "Amsterdam",
  district: "Centrum",
};
const ON_WEBSITE = { label: "On the website", tone: "ok" };

let payload: Payload;
let organiser: User;
let manager: User;

const createUser = (name: string, role: Role) =>
  payload.create({
    collection: "users",
    overrideAccess: true,
    data: { name, email: `${name}@example.test`, password: "for-test", role },
  });

const create = async (
  collection: OrganisedCollection,
  data: object,
  _status: "draft" | "published" = "published",
) => {
  const { id } = await payload.create({
    collection,
    draft: _status === "draft",
    overrideAccess: true,
    data: { slug: "", ...LOCATION, ...data, _status } as never,
  });
  return id;
};

const createCafe = (name: string, data: Partial<Cafe> = {}, status?: "draft") =>
  create(
    "cafes",
    {
      name,
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: TUESDAYS,
      ...data,
    },
    status,
  );

// As a draft, since publishing also needs a translation
const createFestival = (name: string, dates: string[]) =>
  create(
    "festivals",
    {
      name,
      dates: dates.map((date) => ({ date })),
      startTime: "10:00",
      endTime: "17:00",
      location: "Somewhere",
    },
    "draft",
  );

const saveDraft = (
  id: number,
  data: object,
  user?: User,
  approval?: "submit" | "send-back",
) =>
  payload.update({
    collection: "cafes",
    id,
    draft: true,
    overrideAccess: true,
    data: { ...data, _status: "draft" },
    req: { user, query: { approval } } as never,
  });

const link = async (data: Partial<User>) => {
  organiser = await payload.update({
    collection: "users",
    id: organiser.id,
    depth: 0,
    overrideAccess: true,
    data,
  });
};

const getOwn = (collection: OrganisedCollection = "cafes") =>
  getOwnItems(payload, organiser as never, collection, "en", today);

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
  payload.sendEmail = async () => {};
  await payload.delete({
    collection: "users",
    overrideAccess: true,
    where: {},
  });
  await createUser("admin", "admin");
  manager = await createUser("manager", "community-manager");
  organiser = await createUser("organiser", "organiser");
}, 60_000);

beforeEach(async () => {
  for (const collection of ["cafes", "festivals"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
  await link({ cafes: [], festivals: [] });
});

afterAll(() => payload?.destroy());

describe("what an organiser sees", () => {
  it("is nothing without Repair Cafés and festivals of their own", async () => {
    await createCafe("Other");
    expect(await getOwn()).toEqual([]);
    expect(await getOwn("festivals")).toEqual([]);
  });

  it("is their own, with what still has to be done first", async () => {
    const website = await createCafe("A website");
    const submitted = await createCafe("B submitted", {}, "draft");
    const draft = await createCafe("C draft", { openingTimes: [] }, "draft");
    const sentBack = await createCafe("D sent back");
    await createCafe("Other");
    await link({ cafes: [website, submitted, draft, sentBack] });
    await saveDraft(submitted, {}, organiser, "submit");
    await saveDraft(sentBack, { openingTimes: THURSDAYS }, organiser, "submit");
    await saveDraft(
      sentBack,
      { approvalMessage: "Is it?" },
      manager,
      "send-back",
    );

    const date = "Tue 5 Jan, 10:00 - 12:00";
    expect(await getOwn()).toEqual([
      {
        id: sentBack,
        name: "D sent back",
        statuses: [ON_WEBSITE, { label: "Needs changes", tone: "warn" }],
        message: "Is it?",
        // Not the one that isn't approved yet
        date,
        isOver: false,
      },
      {
        id: draft,
        name: "C draft",
        statuses: [{ label: "Draft", tone: "neutral" }],
        date: undefined,
        isOver: false,
      },
      {
        id: submitted,
        name: "B submitted",
        statuses: [{ label: "Waiting for approval", tone: "info" }],
        date,
        isOver: false,
      },
      {
        id: website,
        name: "A website",
        statuses: [ON_WEBSITE],
        date,
        isOver: false,
      },
    ]);
  });

  it("says when changes aren't submitted, or when it isn't on the website now", async () => {
    const changed = await createCafe("Changed");
    const later = await createCafe("Later", {
      startDate: "2027-02-01T12:00:00.000Z",
    });
    await link({ cafes: [changed, later] });
    await saveDraft(changed, { name: "Changed name" });
    const items = await getOwn();
    expect(items.map(({ name, statuses }) => [name, statuses])).toEqual([
      [
        "Changed name",
        [ON_WEBSITE, { label: "Changes not submitted", tone: "neutral" }],
      ],
      ["Later", [{ label: "Starts on 1 February 2027", tone: "neutral" }]],
    ]);
  });

  it("has the next date of festivals, and the last date of what's over", async () => {
    const festivals = [
      await createFestival("Over", [PAST, "2026-11-11T12:00:00.000Z"]),
      await createFestival("Long over", ["2026-11-11T12:00:00.000Z"]),
      await createFestival("Coming", [FUTURE, PAST]),
      await createFestival("Without a date", []),
    ];
    await link({ festivals });
    const items = await getOwn("festivals");
    expect(items.map(({ name, date, isOver }) => [name, date, isOver])).toEqual(
      [
        ["Coming", "Sun 17 Jan, 10:00 - 17:00", false],
        ["Without a date", undefined, false],
        ["Long over", "Wed, 11 Nov 2026, 10:00 - 17:00", true],
        ["Over", "Sun 3 Jan, 10:00 - 17:00", true],
      ],
    );
    expect(items[3].statuses.map(({ label }) => label)).toEqual([
      "Over",
      "Draft",
    ]);
  });

  it("has festivals that are over last, unless they were sent back", async () => {
    const submitted = await createFestival("A over, submitted", [PAST]);
    const coming = await createFestival("B coming", [FUTURE]);
    const sentBack = await createFestival("C over, sent back", [PAST]);
    await link({ festivals: [submitted, coming, sentBack] });
    // Submitting and publishing need a description in both languages
    for (const id of [submitted, coming, sentBack])
      for (const locale of ["nl", "en"] as const)
        await payload.update({
          collection: "festivals",
          id,
          locale,
          draft: true,
          overrideAccess: true,
          data: { description: "Text", _status: "draft" },
        });
    // Since drafts come before what's submitted anyway
    await payload.update({
      collection: "festivals",
      id: coming,
      overrideAccess: true,
      data: { _status: "published" },
    });
    const save = (id: number, user: User, approval: string, data = {}) =>
      payload.update({
        collection: "festivals",
        id,
        draft: true,
        overrideAccess: true,
        data: { ...data, _status: "draft" },
        req: { user, query: { approval } } as never,
      });
    await save(submitted, organiser, "submit");
    await save(sentBack, organiser, "submit");
    await save(sentBack, manager, "send-back", { approvalMessage: "When?" });
    expect((await getOwn("festivals")).map(({ name }) => name)).toEqual([
      "C over, sent back",
      "B coming",
      "A over, submitted",
    ]);
  });

  it("shows the new dates of a festival that was over", async () => {
    const id = await createFestival("Again", [PAST]);
    await payload.db.updateOne({
      collection: "festivals",
      id,
      data: { _status: "published" },
    });
    await link({ festivals: [id] });
    await payload.update({
      collection: "festivals",
      id,
      draft: true,
      overrideAccess: true,
      data: { dates: [{ date: PAST }, { date: FUTURE }], _status: "draft" },
    });
    expect(await getOwn("festivals")).toMatchObject([
      {
        date: "Sun 17 Jan, 10:00 - 17:00",
        isOver: false,
        statuses: [{ label: "Changes not submitted" }],
      },
    ]);
  });
});

describe("what a community manager sees", () => {
  it("is what's waiting for approval", async () => {
    const changed = await createCafe("Changed");
    const added = await createCafe("New", {}, "draft");
    await createCafe("Draft", {}, "draft");
    await link({ cafes: [changed, added] });
    expect(await getWaiting(payload)).toEqual([]);

    await saveDraft(changed, { name: "Changed name" }, organiser, "submit");
    await saveDraft(added, {}, organiser, "submit");
    expect(await getWaiting(payload)).toMatchObject([
      { id: added, name: "New", isNew: true, organisers: ["organiser"] },
      { id: changed, name: "Changed name", isNew: false },
    ]);
  });

  it("is what doesn't have an organiser, except what stopped or is over", async () => {
    await link({ cafes: [await createCafe("With")] });
    await createCafe("Without");
    await createCafe("Draft", {}, "draft");
    await createCafe("Stopped", { endDate: PAST });
    await createFestival("Coming", [FUTURE]);
    await createFestival("Over", [PAST]);
    const { cafes, festivals } = await getWithoutOrganiser(payload, today);
    expect(cafes.map(({ name }) => name)).toEqual(["Draft", "Without"]);
    expect(festivals.map(({ name }) => name)).toEqual(["Coming"]);
  });
});
