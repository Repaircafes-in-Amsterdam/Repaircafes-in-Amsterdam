import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLive } from "./fetchLive";

const stubFetch = (...responses: (Response | Error)[]) => {
  const fetch = vi.fn<(url: URL) => Promise<Response>>();
  for (const response of responses)
    if (response instanceof Error) fetch.mockRejectedValueOnce(response);
    else fetch.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => vi.unstubAllGlobals());

describe("fetchLive", () => {
  it("gets all pages, in all languages", async () => {
    const fetch = stubFetch(
      Response.json({ docs: [{ id: 1 }, { id: 2 }], hasNextPage: true }),
      Response.json({ docs: [{ id: 3 }], hasNextPage: false }),
    );
    expect(await fetchLive("cafes")).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    const urls = fetch.mock.calls.map(([url]) => url);
    expect(urls.map(({ searchParams }) => searchParams.get("page"))).toEqual([
      "1",
      "2",
    ]);
    for (const { origin, pathname, searchParams } of urls) {
      expect(origin + pathname).toBe("https://repaircafe.amsterdam/api/cafes");
      expect(searchParams.get("locale")).toBe("all");
      expect(searchParams.get("depth")).toBe("0");
    }
  });

  it("says why it can't be reached", async () => {
    stubFetch(
      new TypeError("fetch failed", { cause: new Error("getaddrinfo failed") }),
    );
    await expect(fetchLive("pages")).rejects.toThrow(
      /^Couldn't get https:\/\/repaircafe\.amsterdam\/api\/pages.*: fetch failed, getaddrinfo failed$/,
    );
  });

  it("refuses an error or something else than a list", async () => {
    stubFetch(new Response("", { status: 503 }), Response.json({}));
    await expect(fetchLive("pages")).rejects.toThrow("responded with 503");
    await expect(fetchLive("pages")).rejects.toThrow("isn't a list");
  });
});
