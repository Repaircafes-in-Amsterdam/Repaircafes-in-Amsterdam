import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { LOCALES } from "@/app/constants";
import { pageContents } from "./pageContents";
import { getPagePath, parsePagePath, RESERVED_SLUGS } from "./pagePaths";

/** The first part of all paths, also of the ones in folders like (with-map) that aren't in the URL. */
const getSegments = (folder: string): string[] =>
  readdirSync(path.join(import.meta.dirname, "..", folder), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name }) =>
      name.startsWith("(")
        ? getSegments(path.join(folder, name))
        : name.startsWith("[")
          ? []
          : [name],
    );

it("reserves the slugs of all other pages", () => {
  expect([...RESERVED_SLUGS].sort()).toEqual(
    [
      ...LOCALES,
      ...getSegments("app/[locale]"),
      // The rest of app/ has the code of the website
      ...getSegments("app/(payload)").filter((name) => name !== "styles"),
    ].sort(),
  );
  for (const { slug } of pageContents)
    expect(RESERVED_SLUGS).not.toContain(slug);
});

it("has pages at the root of the website", () => {
  expect(getPagePath("pages", "about")).toBe("/about");
  const page = { collection: "pages", slug: "about" };
  expect(parsePagePath("/about")).toEqual(page);
  expect(parsePagePath("/en/about")).toEqual(page);
});
