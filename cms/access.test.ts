import type { AccessArgs } from "payload";
import { describe, expect, it } from "vitest";
import { admin, adminOrSelf, manager, managerOrPublished } from "./access";

const as = (user: { id: number; role: string } | null) =>
  ({ req: { user } }) as unknown as AccessArgs;

const adminUser = { id: 1, role: "admin" };
const communityManager = { id: 2, role: "community-manager" };

describe("admin", () => {
  it("only allows admins", () => {
    expect(admin(as(adminUser))).toBe(true);
    expect(admin(as(communityManager))).toBe(false);
    expect(admin(as(null))).toBe(false);
  });
});

describe("manager", () => {
  it("allows admins and community managers, nobody else", () => {
    expect(manager(as(adminUser))).toBe(true);
    expect(manager(as(communityManager))).toBe(true);
    expect(manager(as({ id: 3, role: "organiser" }))).toBe(false);
    expect(manager(as(null))).toBe(false);
  });
});

describe("managerOrPublished", () => {
  it("only shows drafts to admins and community managers", () => {
    const published = { _status: { equals: "published" } };
    expect(managerOrPublished(as(communityManager))).toBe(true);
    expect(managerOrPublished(as({ id: 3, role: "organiser" }))).toEqual(
      published,
    );
    expect(managerOrPublished(as(null))).toEqual(published);
  });
});

describe("adminOrSelf", () => {
  it("gives admins access to everyone", () => {
    expect(adminOrSelf(as(adminUser))).toBe(true);
  });

  it("limits community managers to their own account", () => {
    expect(adminOrSelf(as(communityManager))).toEqual({ id: { equals: 2 } });
  });

  it("refuses visitors who aren't logged in", () => {
    expect(adminOrSelf(as(null))).toBe(false);
  });
});
