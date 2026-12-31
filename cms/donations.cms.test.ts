// Checks who can change where donations go, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, handleEndpoints, type Payload } from "payload";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { getPaymentLink } from "@/app/data/donations";
import type { Cafe, Donation, User } from "./payload-types";
import type { Role } from "./roles";

// The cache only works within Next.js
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: (getData: unknown) => getData,
}));

const PASSWORD = "only-for-this-test";
const LINK = "https://tikkie.me/pay/one";
const OTHER_LINK = "https://tikkie.me/pay/two";
const PEOPLE: [string, Role][] = [
  // The first user always becomes an admin
  ["admin", "admin"],
  ["manager", "community-manager"],
  ["organiser", "organiser"],
  ["fellow", "organiser"],
  ["stranger", "organiser"],
];

let payload: Payload;
const sendEmail = vi.fn();
const users: Record<string, User> = {};
const tokens: Record<string, string> = {};
let cafe: Cafe;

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
  return { status: response.status, body: await response.json() };
};

const add = (name: string | undefined, data: object = {}) =>
  request("POST", "/donations", name, { cafe: cafe.id, link: LINK, ...data });
const change = (name: string, id: number, data: object) =>
  request("PATCH", `/donations/${id}`, name, data);
const addApproved = async () => {
  const { body } = await add("manager", { approved: true });
  sendEmail.mockReset();
  return (body.doc as Donation).id;
};
const mailed = () =>
  sendEmail.mock.calls.map(([{ to }]) => to.split("@")[0]).sort();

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
    tokens[name] = token!;
  }
}, 60_000);

beforeEach(async () => {
  // Their payment links go with them
  await payload.delete({
    collection: "cafes",
    overrideAccess: true,
    where: {},
  });
  cafe = await payload.create({
    collection: "cafes",
    overrideAccess: true,
    data: {
      name: "Own",
      slug: "own",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      _status: "published",
    },
  });
  for (const name of ["organiser", "fellow"])
    await payload.update({
      collection: "users",
      id: users[name].id,
      overrideAccess: true,
      data: { cafes: [cafe.id] },
    });
  sendEmail.mockReset();
});

it("only works after a community manager approves the first link", async () => {
  // They can't approve it themselves
  const { status, body } = await add("organiser", { approved: true });
  expect(status).toBe(201);
  expect(body.doc.approved).toBe(false);
  expect(await getPaymentLink(cafe)).toBeUndefined();
  expect(mailed()).toEqual(["manager"]);
  sendEmail.mockReset();

  await change("organiser", body.doc.id, { approved: true });
  expect(await getPaymentLink(cafe)).toBeUndefined();

  await change("manager", body.doc.id, { approved: true });
  expect(await getPaymentLink(cafe)).toBe(LINK);
  expect(mailed()).toEqual(["fellow", "organiser"]);
});

it("uses later changes immediately, and tells the others", async () => {
  const id = await addApproved();
  const { status } = await change("organiser", id, { link: OTHER_LINK });
  expect(status).toBe(200);
  expect(await getPaymentLink(cafe)).toBe(OTHER_LINK);
  expect(mailed()).toEqual(["fellow", "manager"]);
  expect(sendEmail.mock.calls[0][0].text).toContain(OTHER_LINK);

  await change("organiser", id, { link: "" });
  expect(await getPaymentLink(cafe)).toBeUndefined();
});

it("is only for the café's own organisers", async () => {
  expect((await add("stranger")).status).toBe(403);
  expect((await add(undefined)).status).toBe(403);
  const id = await addApproved();
  expect((await change("stranger", id, { link: OTHER_LINK })).status).not.toBe(
    200,
  );
  expect((await request("GET", "/donations", "stranger")).body.docs).toEqual(
    [],
  );
  expect((await request("GET", "/donations")).status).toBe(403);
  expect((await request("GET", "/donations", "fellow")).body.docs).toHaveLength(
    1,
  );
  expect(await getPaymentLink(cafe)).toBe(LINK);
});

it("can't move to another café, or be there twice", async () => {
  const id = await addApproved();
  await change("organiser", id, { cafe: cafe.id + 1 });
  expect(await getPaymentLink(cafe)).toBe(LINK);
  expect((await add("organiser")).status).toBe(400);
});

it("refuses unsafe links", async () => {
  const { status, body } = await add("organiser", {
    link: "http://tikkie.me/pay/one",
  });
  expect(status).toBe(400);
  expect(body.errors[0].data.errors[0].message).toContain("https://");
});

it("also tells the others when the response leaves out the link", async () => {
  for (const query of [
    "select[id]=true",
    "select[approved]=false&select[link]=false",
  ]) {
    await payload.delete({
      collection: "donations",
      overrideAccess: true,
      where: {},
    });
    const id = await addApproved();
    const { status } = await request(
      "PATCH",
      `/donations/${id}?${query}`,
      "organiser",
      { link: OTHER_LINK },
    );
    expect(status).toBe(200);
    expect(await getPaymentLink(cafe)).toBe(OTHER_LINK);
    expect(mailed()).toEqual(["fellow", "manager"]);
    expect(sendEmail.mock.calls[0][0].text).toContain(OTHER_LINK);
  }
});

it("can't be approved without a link", async () => {
  expect((await add("manager", { approved: true, link: "" })).status).toBe(400);
  const { status, body } = await add("manager", { link: "" });
  expect(status).toBe(201);
  expect(
    (await change("manager", body.doc.id, { approved: true })).status,
  ).toBe(400);
  await change("organiser", body.doc.id, { link: LINK });
  expect(await getPaymentLink(cafe)).toBeUndefined();
});

it("stays approved without a link for a while", async () => {
  const id = await addApproved();
  await change("organiser", id, { link: "" });
  await change("organiser", id, { link: OTHER_LINK });
  expect(await getPaymentLink(cafe)).toBe(OTHER_LINK);
});

const saveCafe = (data: object, id?: number) =>
  request(id ? "PATCH" : "POST", `/cafes${id ? `/${id}` : ""}`, "manager", {
    address: "Main street 1",
    city: "Amsterdam",
    district: "Centrum",
    latitude: 52.37,
    longitude: 4.88,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
    ],
    _status: "published",
    ...data,
  });

it("keeps an old slug for the café that has it on its QR codes", async () => {
  await addApproved();
  await saveCafe({ slug: "new" }, cafe.id);

  // Also when it's generated from the name
  for (const data of [{ name: "Another", slug: "own" }, { name: "Own" }]) {
    const { status, body } = await saveCafe(data);
    expect(status).toBe(400);
    expect(JSON.stringify(body)).toContain("QR codes");
  }
  const another = await saveCafe({ name: "Another" });
  expect((await saveCafe({ slug: "own" }, another.body.doc.id)).status).toBe(
    400,
  );
  // The café itself can go back to it
  expect((await saveCafe({ slug: "own" }, cafe.id)).status).toBe(200);
});

it("frees an old slug without donations", async () => {
  await saveCafe({ slug: "new" }, cafe.id);
  expect((await saveCafe({ name: "Own" })).status).toBe(201);
});
