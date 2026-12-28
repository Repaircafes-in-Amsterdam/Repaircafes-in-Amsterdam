import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getCafe, getCafes } from "./cafes";

beforeEach(() => vi.stubEnv("DATABASE_URL", ""));
afterEach(() => vi.unstubAllEnvs());

it("shows made-up Repair Cafés without a database", async () => {
  const cafes = await getCafes("nl");
  expect(cafes.length).toBeGreaterThan(0);
  const { slug } = cafes.find(({ closedText }) => closedText)!;
  const dutch = await getCafe(slug, "nl");
  const english = await getCafe(slug, "en");
  expect(dutch?.closedText).toBeTruthy();
  expect(english?.closedText).toBeTruthy();
  expect(english?.closedText).not.toBe(dutch?.closedText);
});
