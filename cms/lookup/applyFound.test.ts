import { expect, it } from "vitest";
import type { Cafe } from "../payload-types";
import { applyFound } from "./applyFound";

const address = {
  address: "Balistraat 48A",
  postcode: "1094 JN",
  city: "Amsterdam",
  district: "Oost" as Cafe["district"],
  latitude: 52.363,
  longitude: 4.934,
};
const found = {
  address,
  email: "info@example.test",
  website: "https://example.test",
};

it("fills in a new café", () => {
  // The city is filled in by default
  expect(applyFound({ city: "Amsterdam" }, found)).toEqual({
    fill: { ...address, email: found.email, website: found.website },
    differences: [],
  });
});

it("only fills in what's missing when the address is the same", () => {
  const { fill, differences } = applyFound(
    { address: "Balistraat 48 a", city: "Amsterdam", latitude: 52.4 },
    { address },
  );
  expect(fill).toEqual({
    postcode: "1094 JN",
    district: "Oost",
    longitude: 4.934,
  });
  expect(differences).toEqual([]);
});

it("never replaces something else, but shows the difference", () => {
  const { fill, differences } = applyFound(
    {
      address: "Javaplein 2",
      city: "Amsterdam",
      email: "other@example.test",
      website: "https://example.test/",
    },
    found,
  );
  expect(fill).toEqual({});
  expect(differences).toEqual([
    {
      field: "address",
      text: "Balistraat 48A, 1094 JN Amsterdam",
      values: address,
    },
    {
      field: "email",
      text: "info@example.test",
      values: { email: "info@example.test" },
    },
  ]);
});

it("doesn't empty anything", () => {
  expect(
    applyFound({}, { address: { address: "A 1", city: "B", postcode: null } }),
  ).toEqual({ fill: { address: "A 1", city: "B" }, differences: [] });
});
