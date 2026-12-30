import { expect, it } from "vitest";
import { parsePagePath } from "./pagePaths";
import { getPreviewUrl } from "./preview";

const getPath = (url: string | null) =>
  new URL(url!, "http://localhost").searchParams.get("path");

it("previews the page in the language that's being edited", () => {
  expect(getPath(getPreviewUrl("cafes", "one", "nl"))).toBe("/cafe/one");
  expect(getPath(getPreviewUrl("cafes", "one", "en"))).toBe("/en/cafe/one");
  expect(getPath(getPreviewUrl("festivals", "one", "en"))).toBe(
    "/en/festival/one",
  );
});

it("has no preview without a slug", () => {
  expect(getPreviewUrl("cafes", undefined, "nl")).toBeNull();
  expect(getPreviewUrl("cafes", "", "nl")).toBeNull();
});

it("knows what a path is the page of", () => {
  const cafe = { collection: "cafes", slug: "one" };
  expect(parsePagePath("/cafe/one")).toEqual(cafe);
  expect(parsePagePath("/en/cafe/one")).toEqual(cafe);
  expect(parsePagePath("/festival/one")).toEqual({
    collection: "festivals",
    slug: "one",
  });
});

it.each([
  "",
  "/",
  "/en",
  "/en/map",
  "/cafe",
  "/cafe/",
  "/cafe/one/two",
  "/events/one",
])("doesn't preview anything on %s", (path) =>
  expect(parsePagePath(path)).toBeUndefined(),
);
