import { describe, expect, it } from "vitest";
import { getAddressText, getMapsLink } from "./getAddress";

const inAmsterdam = { address: "Dorpsstraat 1", city: "Amsterdam" };
const inDiemen = { address: "Dorpsstraat 1", city: "Diemen" };

describe("getAddressText", () => {
  it("only mentions the city when it isn't Amsterdam", () => {
    expect(getAddressText(inAmsterdam)).toBe("Dorpsstraat 1");
    expect(getAddressText(inDiemen)).toBe("Dorpsstraat 1, Diemen");
  });
});

describe("getMapsLink", () => {
  it("always has the city", () => {
    expect(getMapsLink(inAmsterdam)).toContain("Dorpsstraat%201%20Amsterdam");
    expect(getMapsLink(inDiemen)).toContain("Dorpsstraat%201%20Diemen");
  });
});
