// Checks inviting users, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, handleEndpoints, type Payload } from "payload";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

const PASSWORD = "only-for-this-test";
const INVITEE = {
  name: "New <b>person</b>",
  email: "new@example.test",
  role: "community-manager",
};

let payload: Payload;
let adminToken: string;
const sendEmail = vi.fn();

const login = async (email: string, password = PASSWORD) => {
  const { token } = await payload.login({
    collection: "users",
    data: { email, password },
  });
  return token!;
};

const request = async (path: string, token?: string, data?: object) => {
  const response = await handleEndpoints({
    config,
    request: new Request(`http://localhost/api${path}`, {
      method: data ? "POST" : "GET",
      headers: {
        "Accept-Language": "nl",
        ...(data && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `JWT ${token}` }),
      },
      body: data && JSON.stringify(data),
    }),
  });
  return { status: response.status, body: await response.json() };
};

const invite = (
  data: object = INVITEE,
  token: string | undefined = adminToken,
) => request("/users/invite", token, data);

const getInvitee = async () => {
  const { body } = await request(
    `/users?where[email][equals]=${INVITEE.email}&select[name]=true&select[role]=true&select[status]=true`,
    adminToken,
  );
  return body.docs[0];
};

const getResetToken = () =>
  sendEmail.mock.lastCall![0].text.match(
    /http:\/\/localhost\/admin\/reset\/(\w+)/,
  )[1];

const setInvitedUntil = async (invitedUntil: string) =>
  payload.update({
    collection: "users",
    overrideAccess: true,
    where: { email: { equals: INVITEE.email } },
    data: { invitedUntil },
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
  adminToken = await login("admin@example.test");
}, 60_000);

beforeEach(async () => {
  sendEmail.mockReset();
  await payload.delete({
    collection: "users",
    overrideAccess: true,
    where: { email: { equals: INVITEE.email } },
  });
});

afterAll(() => payload?.destroy());

it("lets someone choose a password, which makes them active", async () => {
  expect((await invite()).status).toBe(200);
  expect(sendEmail).toHaveBeenCalledOnce();
  const [{ to, html }] = sendEmail.mock.lastCall!;
  expect(to).toBe(INVITEE.email);
  expect(html).toContain("New &lt;b&gt;person&lt;/b&gt;");
  expect(await getInvitee()).toMatchObject({
    role: "community-manager",
    status: "invited",
  });

  const reset = await request("/users/reset-password", undefined, {
    token: getResetToken(),
    password: "chosen-by-invitee",
  });
  expect(reset.status).toBe(200);
  expect((await getInvitee()).status).toBe("active");
  expect(await login(INVITEE.email, "chosen-by-invitee")).toBeTruthy();
});

it("refuses a password of fewer than 6 characters", async () => {
  await invite();
  const choose = (password: string) =>
    request("/users/reset-password", undefined, {
      token: getResetToken(),
      password,
    });

  const refused = await choose("12345");
  expect(refused.status).toBe(400);
  expect(JSON.stringify(refused.body)).toContain("6");
  expect((await getInvitee()).status).toBe("invited");

  expect((await choose("123456")).status).toBe(200);

  // The same on the account page
  const { id } = await getInvitee();
  const change = (password: string) =>
    payload.update({
      collection: "users",
      id,
      data: { password },
      overrideAccess: true,
    });
  await expect(change("12345")).rejects.toThrow();
  await expect(change("654321")).resolves.toBeTruthy();
});

it("gives them a week", async () => {
  await invite();
  const user = await payload.db.findOne<{
    id: number;
    resetPasswordExpiration: string;
  }>({
    collection: "users",
    where: { email: { equals: INVITEE.email } },
  });
  const days =
    (new Date(user!.resetPasswordExpiration).getTime() - Date.now()) /
    (24 * 60 * 60 * 1000);
  expect(days).toBeCloseTo(7, 1);
});

it("can invite someone again, with other details", async () => {
  await invite();
  const oldToken = getResetToken();
  await setInvitedUntil("2020-01-01T12:00:00.000Z");
  expect((await getInvitee()).status).toBe("expired");

  expect((await invite({ ...INVITEE, role: "admin" })).status).toBe(200);
  expect(await getInvitee()).toMatchObject({
    role: "admin",
    status: "invited",
  });
  const reset = await request("/users/reset-password", undefined, {
    token: oldToken,
    password: "chosen-by-invitee",
  });
  expect(reset.status).toBe(403);
});

it("doesn't invite someone who already uses their account", async () => {
  const { status } = await invite({
    ...INVITEE,
    email: "Manager@example.test",
    role: "admin",
  });
  expect(status).toBe(409);
  expect(sendEmail).not.toHaveBeenCalled();
});

it("doesn't change someone who accepts while being invited again", async () => {
  await invite();
  const oldToken = getResetToken();
  sendEmail.mockClear();
  const find = payload.find.bind(payload);
  const spy = vi.spyOn(payload, "find").mockImplementationOnce((async (
    options: Parameters<typeof find>[0],
  ) => {
    const result = await find(options);
    await request("/users/reset-password", undefined, {
      token: oldToken,
      password: "chosen-by-invitee",
    });
    return result;
  }) as typeof payload.find);
  const { status } = await invite({ ...INVITEE, role: "admin" });
  spy.mockRestore();

  expect(status).toBe(409);
  expect(sendEmail).not.toHaveBeenCalled();
  expect(await getInvitee()).toMatchObject({
    role: "community-manager",
    status: "active",
  });
});

it("only has a working link in the email with the right role", async () => {
  await invite();
  sendEmail.mockClear();
  await Promise.all([invite(), invite({ ...INVITEE, role: "admin" })]);
  const user = await payload.db.findOne<{
    id: number;
    role: string;
    resetPasswordToken: string;
  }>({
    collection: "users",
    where: { email: { equals: INVITEE.email } },
  });
  const texts = sendEmail.mock.calls.map(([{ text }]) => text as string);
  expect(texts).toHaveLength(2);
  const working = texts.filter((text) =>
    text.includes(user!.resetPasswordToken),
  );
  expect(working).toHaveLength(1);
  expect(working[0]).toContain(
    user!.role === "admin" ? "als beheerder" : "als communitymanager",
  );
});

it("can be tried again when the email couldn't be sent", async () => {
  sendEmail.mockRejectedValueOnce(new Error("No connection"));
  expect((await invite()).status).toBe(502);
  expect((await invite()).status).toBe(200);
});

it.each([{ name: " " }, { email: "new@example" }, { role: "owner" }])(
  "refuses %j",
  async (wrong) => {
    expect((await invite({ ...INVITEE, ...wrong })).status).toBe(400);
    expect(await getInvitee()).toBeUndefined();
  },
);

it("only lets admins invite people", async () => {
  const managerToken = await login("manager@example.test");
  expect((await invite(INVITEE, managerToken)).status).toBe(403);
  expect((await request("/users/invite", undefined, INVITEE)).status).toBe(403);
  // Nor through Payload's own way to add a user
  expect(
    (
      await request("/users", managerToken, {
        ...INVITEE,
        password: PASSWORD,
      })
    ).status,
  ).toBe(403);
  expect(await getInvitee()).toBeUndefined();
});
