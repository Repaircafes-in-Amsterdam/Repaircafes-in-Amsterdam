import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getFestival, getFestivals } from "./festivals";

beforeEach(() => vi.stubEnv("DATABASE_URL", ""));
afterEach(() => vi.unstubAllEnvs());

it("shows made-up festivals without a database", async () => {
  const festivals = await getFestivals("nl");
  expect(festivals.length).toBeGreaterThan(0);
  const { slug } = festivals[0];
  const dutch = await getFestival(slug, "nl");
  const english = await getFestival(slug, "en");
  expect(dutch?.description).toBeTruthy();
  expect(english?.description).toBeTruthy();
  expect(english?.description).not.toBe(dutch?.description);
});

it("falls back to Dutch for an unknown language", async () => {
  expect(await getFestivals("unknown")).toEqual(await getFestivals("nl"));
});
