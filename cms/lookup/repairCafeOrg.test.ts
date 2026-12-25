import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findOnRepairCafeOrg,
  getOrgSlug,
  parseOrgAddress,
} from "./repairCafeOrg";

afterEach(() => vi.unstubAllGlobals());

it.each([
  "https://www.repaircafe.org/cafe/repair-cafe-diemen",
  "https://repaircafe.org/en/cafe/repair-cafe-diemen/",
  " https://www.repaircafe.org/cafe/repair-cafe-diemen/?lang=nl ",
])("gets the café from %s", (link) => {
  expect(getOrgSlug(link)).toBe("repair-cafe-diemen");
});

it.each([
  "",
  "repair-cafe-diemen",
  "https://www.repaircafe.org/",
  "https://repaircafe.amsterdam/cafe/diemen",
  "https://repaircafe.org.example.com/cafe/repair-cafe-diemen",
])("refuses '%s'", (link) => {
  expect(getOrgSlug(link)).toBeUndefined();
});

it.each([
  [
    "Buurthuis, Dorpsstraat 5, 1111 AB Diemen, Nederland",
    { address: "Dorpsstraat 5", postcode: "1111 AB", city: "Diemen" },
  ],
  [
    "Dorpsstraat 5, Diemen, 1111AB",
    { address: "Dorpsstraat 5", postcode: "1111 AB", city: "Diemen" },
  ],
  [
    "Lutmastraat, 1073 GR Amsterdam, Nederland",
    { address: "Lutmastraat", postcode: "1073 GR", city: "Amsterdam" },
  ],
])("reads the address %s", (text, expected) => {
  expect(parseOrgAddress(text)).toEqual(expected);
});

describe("findOnRepairCafeOrg", () => {
  const cafe = {
    address: "Dorpsstraat 5, 1111 AB Diemen, Nederland",
    coordinate: "52.3415411,4.9566700",
    email: "info@example.test",
    external_link: "www.example.test",
  };
  const mock = (cafes: unknown[], addresses: unknown[] = []) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(
          url.includes("pdok") ? { response: { docs: addresses } } : cafes,
        ),
      ),
    );

  it("uses the official address", async () => {
    mock(
      [cafe],
      [
        {
          straatnaam: "Dorpsstraat",
          huisnummer: 5,
          huis_nlt: "5",
          postcode: "1111AC",
          woonplaatsnaam: "Diemen",
          wijkcode: "WK038402",
          centroide_ll: "POINT(4.9 52.3)",
        },
      ],
    );
    expect(await findOnRepairCafeOrg("diemen")).toEqual({
      address: {
        address: "Dorpsstraat 5",
        postcode: "1111 AC",
        city: "Diemen",
        district: "Diemen",
        latitude: 52.3,
        longitude: 4.9,
      },
      email: "info@example.test",
      website: "https://www.example.test",
    });
  });

  it("uses their coordinates when the address isn't found", async () => {
    mock([cafe]);
    expect((await findOnRepairCafeOrg("diemen"))?.address).toEqual({
      address: "Dorpsstraat 5",
      postcode: "1111 AB",
      city: "Diemen",
      latitude: 52.341541,
      longitude: 4.95667,
    });
  });

  it.each([
    "https://repaircafe.amsterdam/cafe/diemen",
    "https://www.repaircafe.org",
    "Repaircafe.amsterdam",
    null,
  ])("doesn't use %s as the website", async (external_link) => {
    mock([{ ...cafe, external_link }]);
    expect((await findOnRepairCafeOrg("diemen"))?.website).toBeUndefined();
  });

  it("finds nothing for a page that doesn't exist", async () => {
    mock([]);
    expect(await findOnRepairCafeOrg("nowhere")).toBeUndefined();
  });
});
