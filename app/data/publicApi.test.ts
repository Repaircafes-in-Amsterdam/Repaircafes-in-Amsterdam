import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cachePublicApi } from "./publicApi";

// Like the cache of Next.js, which only works within Next.js. Errors aren't remembered.
vi.mock("next/cache", () => ({
  unstable_cache: (
    getData: (...args: unknown[]) => Promise<unknown>,
    [tag]: string[],
  ) => {
    const results = new Map<string, unknown>();
    return async (...args: unknown[]) => {
      const key = JSON.stringify([tag, ...args]);
      if (!results.has(key)) results.set(key, await getData(...args));
      return results.get(key);
    };
  },
}));

const fromPayload = vi.fn(async (request: Request) => {
  const { pathname } = new URL(request.url);
  return new Response(request.url, {
    status: pathname.endsWith("/unknown") ? 404 : 200,
  });
});

let api: ReturnType<typeof cachePublicApi>;

const get = async (path: string, headers: Record<string, string> = {}) => {
  const slug = path.split("?")[0].split("/").slice(1);
  const response = await api(
    new Request(`https://example.test/api${path}`, { headers }),
    { params: Promise.resolve({ slug }) },
  );
  return { status: response.status, body: await response.text() };
};

beforeEach(() => {
  vi.stubEnv("DATABASE_URL", "postgresql://example.test");
  fromPayload.mockClear();
  api = cachePublicApi(fromPayload);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each(["/cafes?limit=0", "/cafes/1", "/festivals", "/pages"])(
  "remembers %s for visitors",
  async (path) => {
    const first = await get(path);
    expect(first.status).toBe(200);
    expect(await get(path)).toEqual(first);
    expect(fromPayload).toHaveBeenCalledTimes(1);
  },
);

it("keeps different questions apart", async () => {
  const dutch = await get("/cafes?locale=nl");
  const english = await get("/cafes?locale=en");
  expect(dutch.body).not.toBe(english.body);
});

it.each<Record<string, string>>([
  { Cookie: "payload-token=secret" },
  { Authorization: "JWT secret" },
  { Authorization: "users API-Key secret" },
])("doesn't remember anything for users", async (headers) => {
  await get("/cafes");
  await get("/cafes", headers);
  await get("/cafes", headers);
  expect(fromPayload).toHaveBeenCalledTimes(3);
  expect([...fromPayload.mock.lastCall![0].headers]).toHaveLength(1);
});

it("doesn't pass on anything of the visitor", async () => {
  await get("/cafes", { "Accept-Language": "en", "X-Other": "value" });
  expect([...fromPayload.mock.lastCall![0].headers]).toEqual([]);
});

it("doesn't remember errors", async () => {
  expect((await get("/cafes/unknown")).status).toBe(404);
  expect((await get("/cafes/unknown")).status).toBe(404);
  expect(fromPayload).toHaveBeenCalledTimes(2);
});

it("leaves the rest of the API alone", async () => {
  await get("/users/me");
  await get("/users/me");
  expect(fromPayload).toHaveBeenCalledTimes(2);
});

it("gets the Repair Cafés again on another day", async () => {
  const today = vi.spyOn(Temporal.Now, "plainDateISO");
  today.mockReturnValue(Temporal.PlainDate.from("2027-01-05"));
  await get("/cafes");
  await get("/festivals");
  today.mockReturnValue(Temporal.PlainDate.from("2027-01-06"));
  await get("/cafes");
  await get("/festivals");
  expect(fromPayload).toHaveBeenCalledTimes(3);
});
