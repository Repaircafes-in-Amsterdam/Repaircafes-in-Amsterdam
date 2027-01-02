import { afterEach, expect, it, vi } from "vitest";
import fetchPublished from "./fetchPublished.mjs";

afterEach(() => vi.unstubAllGlobals());

const respond = (body, options) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, options)),
  );

it("returns everything that's published, in both languages", async () => {
  respond(JSON.stringify({ docs: [{ slug: "a" }], totalDocs: 1 }));
  expect(await fetchPublished("cafes")).toEqual([{ slug: "a" }]);
  expect(fetch.mock.calls[0][0]).toBe(
    "https://repaircafe.amsterdam/api/cafes?limit=0&depth=0&locale=all",
  );
});

it.each([
  ["HTTP 500", "{}", { status: 500 }],
  ["isn't JSON", "<html>"],
  ["returned nothing", '{"docs":[],"totalDocs":0}'],
  ["returned nothing", "{}"],
  ["returned 1 of 43", '{"docs":[{}],"totalDocs":43}'],
])("stops when it %s", async (message, body, options) => {
  respond(body, options);
  await expect(fetchPublished("cafes")).rejects.toThrow(message);
});

it("stops when the website can't be reached", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("fetch failed", { cause: { code: "ENOTFOUND" } });
    }),
  );
  await expect(fetchPublished("festivals")).rejects.toThrow("ENOTFOUND");
});
