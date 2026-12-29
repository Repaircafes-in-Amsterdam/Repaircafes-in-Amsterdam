// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { PATH_HEADER } from "./app/constants";
import proxy from "./proxy";

const open = (path: string, cookie = "") =>
  proxy(
    new NextRequest(`http://localhost${path}`, {
      headers: { "Accept-Language": "en", Cookie: cookie },
    }),
  );

// How Next.js passes on headers from the proxy
const getPath = (response: Response) =>
  response.headers.get(`x-middleware-request-${PATH_HEADER}`);

it("tells which page is open while previewing", () => {
  const preview = "__prerender_bypass=value; NEXT_LOCALE=en";
  expect(getPath(open("/cafe/one", preview))).toBe("/cafe/one");
  expect(getPath(open("/en/cafe/one", preview))).toBe("/en/cafe/one");
});

it("leaves visitors alone", () => {
  expect(getPath(open("/en/cafe/one"))).toBeNull();
  // In the language of their browser
  expect(open("/cafe/one").headers.get("Location")).toBe(
    "http://localhost/en/cafe/one",
  );
});
