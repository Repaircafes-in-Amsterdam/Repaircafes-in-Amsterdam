// Checks that old pages redirect when a slug changes, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, type Payload } from "payload";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Cafe } from "./payload-types";

let payload: Payload;

const createCafe = (slug: string, _status: Cafe["_status"] = "published") =>
  payload.create({
    collection: "cafes",
    overrideAccess: true,
    data: {
      name: "Redirect",
      slug,
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      _status,
    },
  });

const publish = (id: number, data: Partial<Cafe>) =>
  payload.update({
    collection: "cafes",
    id,
    overrideAccess: true,
    data: { ...data, _status: "published" },
  });

const saveDraft = (id: number, data: Partial<Cafe>) =>
  payload.update({
    collection: "cafes",
    id,
    draft: true,
    overrideAccess: true,
    data: { ...data, _status: "draft" },
  });

const getRedirects = async () => {
  const { docs } = await payload.find({
    collection: "redirects",
    depth: 0,
    limit: 0,
    overrideAccess: true,
    sort: "from",
  });
  return docs.map(({ from, to }) => [from, to.relationTo, to.value]);
};

beforeAll(async () => {
  payload = await getPayload({ config });
});

beforeEach(async () => {
  for (const collection of ["redirects", "cafes", "festivals"] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
});

describe("a changed slug", () => {
  it("redirects the old page", async () => {
    const { id } = await createCafe("one");
    await publish(id, { slug: "two" });
    expect(await getRedirects()).toEqual([["/cafe/one", "cafes", id]]);
  });

  it("keeps older redirects working", async () => {
    const { id } = await createCafe("one");
    await publish(id, { slug: "two" });
    await publish(id, { slug: "three" });
    expect(await getRedirects()).toEqual([
      ["/cafe/one", "cafes", id],
      ["/cafe/two", "cafes", id],
    ]);
  });

  it("can go back to an earlier one", async () => {
    const { id } = await createCafe("one");
    await publish(id, { slug: "two" });
    await publish(id, { slug: "one" });
    expect(await getRedirects()).toEqual([["/cafe/two", "cafes", id]]);
  });

  it("only redirects once it's published", async () => {
    const { id } = await createCafe("one");
    await saveDraft(id, { slug: "two" });
    await saveDraft(id, { slug: "three" });
    expect(await getRedirects()).toEqual([]);
    await publish(id, {});
    expect(await getRedirects()).toEqual([["/cafe/one", "cafes", id]]);
  });

  it("redirects to the latest one that used it", async () => {
    const first = await createCafe("one");
    await publish(first.id, { slug: "two" });
    const second = await createCafe("one");
    await publish(second.id, { slug: "three" });
    expect(await getRedirects()).toEqual([["/cafe/one", "cafes", second.id]]);
  });

  it("doesn't redirect something that wasn't on the website", async () => {
    const { id } = await createCafe("one", "draft");
    await publish(id, { slug: "two" });
    expect(await getRedirects()).toEqual([]);
  });

  it("works for festivals too", async () => {
    const { id } = await payload.create({
      collection: "festivals",
      locale: "nl",
      draft: true,
      overrideAccess: true,
      data: {
        name: "Festival",
        slug: "one",
        dates: [{ date: "2027-01-05T12:00:00.000Z" }],
        startTime: "10:00",
        endTime: "12:00",
        location: "Hall",
        address: "Main street 1",
        city: "Amsterdam",
        district: "Centrum",
        description: "Festival",
        _status: "draft",
      },
    });
    // Publishing needs both languages
    await payload.update({
      collection: "festivals",
      id,
      locale: "en",
      overrideAccess: true,
      data: { description: "English", _status: "published" },
    });
    await payload.update({
      collection: "festivals",
      id,
      overrideAccess: true,
      data: { slug: "two", _status: "published" },
    });
    expect(await getRedirects()).toEqual([["/festival/one", "festivals", id]]);
  });
});

it("isn't added when something else changes", async () => {
  const { id } = await createCafe("one");
  await publish(id, { name: "Another name" });
  expect(await getRedirects()).toEqual([]);
});

it("is removed together with what it redirects to", async () => {
  const { id } = await createCafe("one");
  await publish(id, { slug: "two" });
  await payload.delete({ collection: "cafes", id, overrideAccess: true });
  expect(await getRedirects()).toEqual([]);
});
