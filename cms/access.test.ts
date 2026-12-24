import type { AccessArgs } from "payload";
import { describe, expect, it } from "vitest";
import { admin, adminOrSelf } from "./access";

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
