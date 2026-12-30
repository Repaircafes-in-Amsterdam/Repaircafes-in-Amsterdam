import { describe, expect, it } from "vitest";
import {
  getDatabaseUrl,
  getEmail,
  getOrigins,
  isLocalDatabase,
  parseSender,
} from "./environment";

it.each([
  ["postgresql://a:b@127.0.0.1:5433/repaircafes", true],
  ["postgresql://a:b@localhost/repaircafes", true],
  ["postgresql://a:b@ep-x.eu-central-1.aws.neon.tech/neondb", false],
  ["postgresql://localhost:b@example.org/localhost", false],
  ["", false],
])("knows whether %s is on this computer", (DATABASE_URL, expected) => {
  expect(isLocalDatabase({ DATABASE_URL })).toBe(expected);
});

it.each([
  ["?sslmode=require", "?sslmode=verify-full"],
  [
    "?sslmode=require&channel_binding=require",
    "?sslmode=verify-full&channel_binding=require",
  ],
  [
    "?channel_binding=require&sslmode=require",
    "?channel_binding=require&sslmode=verify-full",
  ],
  ["?sslmode=verify-full", "?sslmode=verify-full"],
  ["?sslmode=disable", "?sslmode=disable"],
  ["", ""],
])("checks the certificate of a database with %s", (search, expected) => {
  const address = "postgresql://a:b@example.org/neondb";
  expect(getDatabaseUrl({ DATABASE_URL: address + search })).toBe(
    address + expected,
  );
});

it("only trusts the address it runs at", () => {
  expect(getOrigins({})).toEqual([]);
  expect(
    getOrigins({
      VERCEL_ENV: "preview",
      VERCEL_URL: "a.vercel.app",
      VERCEL_BRANCH_URL: "b.vercel.app",
    }),
  ).toEqual(["https://a.vercel.app", "https://b.vercel.app"]);
  expect(
    getOrigins({ VERCEL_ENV: "production", VERCEL_URL: "a.vercel.app" }),
  ).toEqual(["https://repaircafe.amsterdam"]);
});

it.each([
  ["Repair Café <info@example.org>", "Repair Café", "info@example.org"],
  ['"Repair Café <info@example.org>"', "Repair Café", "info@example.org"],
  ['"Repair Café" <info@example.org>', "Repair Café", "info@example.org"],
  ["info@example.org", "Repair Cafés in Amsterdam", "info@example.org"],
])("splits the sender %s", (sender, name, address) => {
  expect(parseSender(sender)).toEqual({ name, address });
});

describe("email", () => {
  const settings = {
    SMTP_HOST: "smtp.example.org",
    SMTP_USER: "info",
    SMTP_PASSWORD: "secret",
    MAIL_FROM: "Repair Café <info@example.org>",
  };

  it("is only sent from Vercel", async () => {
    expect(getEmail(settings)).toBeUndefined();
    expect(getEmail({ VERCEL_ENV: "production" })).toBeUndefined();
    const adapter = await getEmail({ ...settings, VERCEL_ENV: "production" });
    expect(adapter).toBeTypeOf("function");
  });
});
