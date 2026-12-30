// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import nextEnv from "@next/env";
import { afterEach, expect, it } from "vitest";
import {
  getDatabaseName,
  getDemoEnv,
  getNetworkAddresses,
  isDemoDatabase,
  isDemoDatabaseName,
} from "./utils.mjs";

const SERVER = "postgresql://repaircafes:repaircafes@127.0.0.1:5433";
const DEMO = `${SERVER}/repaircafes_demo_a_123456`;

const originalEnv = { ...process.env };
afterEach(() => {
  process.env = { ...originalEnv };
});

it("gives every folder its own database", () => {
  const name = getDatabaseName("/a/My project's-worktree");
  expect(name).toMatch(/^repaircafes_demo_my_project_s_worktree_\w{6}$/);
  expect(getDatabaseName("/b/My project's-worktree")).not.toBe(name);
  const long = getDatabaseName(`/a/${"long-".repeat(50)}`);
  // The most Postgres allows, it cuts off the rest
  expect(long.length).toBeLessThanOrEqual(63);
  expect([name, long].every(isDemoDatabaseName)).toBe(true);
});

it.each([
  [DEMO, true],
  [`${SERVER}/repaircafes`, false],
  [`${SERVER}/repaircafes_test`, false],
  [`${SERVER}/repaircafes_demo_a"; drop database repaircafes`, false],
  [`${DEMO}?host=example.org`, false],
  ["postgresql://a:b@x.neon.tech/repaircafes_demo_a_123456", false],
  ["", false],
  [undefined, false],
])("knows whether %s is a demo database", (address, expected) => {
  expect(isDemoDatabase(address)).toBe(expected);
});

it("refuses other databases", () => {
  expect(() => getDemoEnv({}, `${SERVER}/repaircafes`)).toThrow();
});

it("isn't changed by .env.local", () => {
  const dangerous = {
    DATABASE_URL: `${SERVER}/repaircafes`,
    DATABASE_URL_UNPOOLED: "postgresql://a:b@x.neon.tech/live",
    LIVE_DATABASE_URL: "postgresql://a:b@x.neon.tech/live",
    PAYLOAD_DROP_DATABASE: "true",
    SMTP_HOST: "smtp.example.org",
    SMTP_USER: "info",
    SMTP_PASSWORD: "secret",
    MAIL_FROM: "info@example.org",
    VERCEL_ENV: "production",
    NEXT_PUBLIC_POSTHOG_KEY: "key",
  };
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "demo-"));
  try {
    fs.writeFileSync(
      path.join(folder, ".env.local"),
      Object.entries(dangerous)
        .map(([name, value]) => `${name}=${value}\n`)
        .join(""),
    );
    // Also when they're set in the terminal
    const env = getDemoEnv({ ...dangerous, MAIL_FROM: undefined }, DEMO);
    process.env = { ...env };
    delete process.env.MAIL_FROM;
    // What Next.js and Payload use
    nextEnv.loadEnvConfig(folder, true, console, true);

    // Proves that the file is read
    expect(process.env.MAIL_FROM).toBe("info@example.org");
    expect(process.env.DATABASE_URL).toBe(DEMO);
    for (const name of Object.keys(dangerous))
      if (!["DATABASE_URL", "MAIL_FROM"].includes(name))
        expect(process.env[name], name).toBe("");
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
});

it("finds the addresses for a phone on the same network", () => {
  const ipv4 = (address, internal = false) => ({
    address,
    family: "IPv4",
    internal,
  });
  expect(
    getNetworkAddresses({
      lo: [ipv4("127.0.0.1", true)],
      wlan0: [ipv4("192.168.1.5"), { address: "fe80::1", family: "IPv6" }],
      "br-d9237709501d": [ipv4("172.18.0.1")],
      docker0: [ipv4("172.17.0.1")],
    }),
  ).toEqual(["192.168.1.5"]);
});
