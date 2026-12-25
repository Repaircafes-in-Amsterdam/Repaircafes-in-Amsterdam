import { afterEach, describe, expect, it, vi } from "vitest";
import { findAddress, parseAddress } from "./address";

const found = (
  straatnaam: string,
  huis_nlt: string,
  woonplaatsnaam = "Amsterdam",
  wijkcode = "WK0363MF",
) => ({
  straatnaam,
  huisnummer: Number.parseInt(huis_nlt),
  huis_nlt,
  postcode: "1094JN",
  woonplaatsnaam,
  wijkcode,
  centroide_ll: "POINT(4.93410871 52.36300921)",
});

const mockResults = (...results: ReturnType<typeof found>[][]) => {
  const fetch = vi.fn();
  for (const docs of results)
    fetch.mockResolvedValueOnce(Response.json({ response: { docs } }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const getQuery = (fetch: ReturnType<typeof mockResults>, call = 0) =>
  new URL(fetch.mock.calls[call][0]).searchParams.get("q");

afterEach(() => vi.unstubAllGlobals());

it.each([
  ["Balistraat 48 A", "Balistraat", 48, "A"],
  ["Johan van Hasseltkade 225-b", "Johan van Hasseltkade", 225, "b"],
  ["Arent Krijtsstraat 48hs", "Arent Krijtsstraat", 48, "hs"],
  ["Erich Salomonstraat 135 - 151", "Erich Salomonstraat", 135, ""],
  ["OBA maakplaats, Javaplein 2 (oost)", "Javaplein", 2, ""],
  ["1e Helmersstraat 106", "1e Helmersstraat", 106, ""],
])("splits %s", (address, street, number, addition) => {
  expect(parseAddress(address)).toEqual({ street, number, addition });
});

it("can't split an address without a house number", () => {
  expect(parseAddress("Lutmastraat")).toBeUndefined();
});

describe("findAddress", () => {
  it("finds the postcode, district and coordinates", async () => {
    mockResults([found("Balistraat", "48"), found("Balistraat", "48A")]);
    expect(await findAddress("Balistraat 48 a", "Amsterdam")).toEqual({
      isExact: true,
      addresses: [
        {
          address: "Balistraat 48A",
          postcode: "1094 JN",
          city: "Amsterdam",
          district: "Oost",
          latitude: 52.363009,
          longitude: 4.934109,
        },
      ],
    });
  });

  it("recognizes a street with initials", async () => {
    mockResults([found("Arent Janszoon Ernststraat", "112")]);
    expect(
      (await findAddress("A.J. Ernststraat 112", "Amsterdam")).isExact,
    ).toBe(true);
  });

  it("tries again without an addition they don't know", async () => {
    const fetch = mockResults(
      [found("Arent Krijtsstraat", "1A", "Diemen", "WK038402")],
      [found("Arent Krijtsstraat", "48-K1", "Diemen", "WK038402")],
    );
    const { isExact, addresses } = await findAddress(
      "Arent Krijtsstraat 48hs",
      "Diemen",
    );
    expect(isExact).toBe(true);
    expect(addresses[0].district).toBe("Diemen");
    expect(getQuery(fetch, 0)).toContain("48hs");
    expect(getQuery(fetch, 1)).not.toContain("hs");
  });

  it("tries again without the postcode of a previous address", async () => {
    const fetch = mockResults(
      [found("Tussen Meer", "90A")],
      [found("Balistraat", "48")],
    );
    expect(
      (await findAddress("Balistraat 48", "Amsterdam", "1069 DS")).isExact,
    ).toBe(true);
    expect(getQuery(fetch, 0)).toContain("1069 DS");
    expect(getQuery(fetch, 1)).not.toContain("1069");
  });

  it.each([
    ["another number", found("Balistraat", "50")],
    ["another street", found("Javastraat", "48")],
    ["another city", found("Balistraat", "48", "Utrecht", "WK034401")],
  ])("doesn't use %s", async (_, result) => {
    mockResults([result], []);
    expect(await findAddress("Balistraat 48", "Amsterdam")).toEqual({
      isExact: false,
      addresses: [],
    });
  });

  it("suggests addresses with the spelling corrected", async () => {
    const fetch = mockResults([found("Bilderdijkkade", "48A")]);
    fetch.mockResolvedValueOnce(
      Response.json({
        response: { docs: [] },
        spellcheck: {
          collations: [
            "collation",
            { collationQuery: "balistraat 48 amsterdam" },
          ],
        },
      }),
    );
    fetch.mockResolvedValueOnce(
      Response.json({ response: { docs: [found("Balistraat", "48")] } }),
    );
    const { isExact, addresses } = await findAddress(
      "Balistrat 48",
      "Amsterdam",
    );
    expect(isExact).toBe(false);
    expect(addresses.map(({ address }) => address)).toEqual(["Balistraat 48"]);
    expect(getQuery(fetch, 2)).toBe("balistraat 48 amsterdam");
  });

  it("fails when PDOK doesn't work", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 503 })),
    );
    await expect(findAddress("Balistraat 48", "Amsterdam")).rejects.toThrow(
      "503",
    );
  });
});
