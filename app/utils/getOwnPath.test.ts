import { expect, it } from "vitest";
import getOwnPath from "./getOwnPath";

it.each([
  ["/about", "/about"],
  ["/en/about", "/about"],
  ["/en", "/"],
  [
    "https://repaircafe.amsterdam/en/events?district=Noord#a",
    "/events?district=Noord#a",
  ],
  ["https://repaircafe.amsterdam", "/"],
])("finds the page of %s", (link, path) => {
  expect(getOwnPath(link)).toBe(path);
});

it.each([
  "https://www.repaircafe.org/about",
  "mailto:info@repaircafe.amsterdam",
  "/admin",
  "/api/cafes.csv",
  "/sitemap.xml",
])("leaves %s as it is", (link) => {
  expect(getOwnPath(link)).toBeUndefined();
});
