import { expect, it } from "vitest";
import { getDonationEvent } from "./donations";

const link = "https://example.org/one";
const other = "https://example.org/two";

it("asks for approval once", () => {
  expect(getDonationEvent({ link })).toBe("submitted");
  expect(getDonationEvent({ link: other }, { link })).toBeUndefined();
  expect(getDonationEvent({ link: null }, { link })).toBeUndefined();
});

it("tells about the approval", () => {
  const approved = { link, approved: true };
  expect(getDonationEvent(approved, { link, approved: false })).toBe(
    "approved",
  );
  expect(getDonationEvent(approved)).toBe("approved");
});

it("tells about every change after that", () => {
  const before = { link, approved: true };
  expect(getDonationEvent(before, before)).toBeUndefined();
  expect(getDonationEvent({ link: other, approved: true }, before)).toBe(
    "changed",
  );
  expect(getDonationEvent({ link: null, approved: true }, before)).toBe(
    "removed",
  );
});
