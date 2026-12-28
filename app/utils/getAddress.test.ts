import { describe, expect, it } from "vitest";
import { getFullAddress, getMapsLink, getShortAddress } from "./getAddress";

const inAmsterdam = { address: "Dorpsstraat 1", city: "Amsterdam" };
const inDiemen = { address: "Dorpsstraat 1", city: "Diemen" };

describe("getShortAddress", () => {
  it("only mentions the city when it isn't Amsterdam", () => {
    expect(getShortAddress(inAmsterdam)).toBe("Dorpsstraat 1");
    expect(getShortAddress(inDiemen)).toBe("Dorpsstraat 1, Diemen");
  });
});

describe("getFullAddress", () => {
  it("always has the city", () => {
    expect(getFullAddress(inAmsterdam)).toBe("Dorpsstraat 1, Amsterdam");
    expect(getFullAddress(inDiemen)).toBe("Dorpsstraat 1, Diemen");
  });
});

describe("getMapsLink", () => {
  it("always has the city", () => {
    expect(getMapsLink(inAmsterdam)).toContain("Dorpsstraat%201%20Amsterdam");
    expect(getMapsLink(inDiemen)).toContain("Dorpsstraat%201%20Diemen");
  });
});
