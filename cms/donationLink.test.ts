import { expect, it } from "vitest";
import { getDonationUrl, isDonationLink } from "./donationLink";

it("has a short address on the live website", () => {
  expect(getDonationUrl("jeltje")).toBe(
    "https://repaircafe.amsterdam/d/jeltje",
  );
});

it("accepts any secure link", () => {
  expect(isDonationLink("https://tikkie.me/pay/abc123")).toBe(true);
  expect(isDonationLink("https://jeltje.example.org/doneren?a=1")).toBe(true);
});

it("refuses links that aren't safe or can't work", () => {
  for (const link of [
    "http://tikkie.me/pay/abc123",
    "javascript:alert(1)",
    "https://tikkie.me@example.org/pay",
    "https://repaircafe.amsterdam/d/jeltje",
    "https://www.repaircafe.amsterdam/d/jeltje",
    "tikkie",
  ])
    expect(isDonationLink(link), link).toBe(false);
});
