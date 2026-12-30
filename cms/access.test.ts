import type { AccessArgs } from "payload";
import { describe, expect, it } from "vitest";
import {
  admin,
  adminOrSelf,
  adminOrSelfUnlessAssistant,
  editor,
  editorOrPublished,
  manager,
} from "./access";

const as = (user: { id: number; role: string } | null) =>
  ({ req: { user } }) as unknown as AccessArgs;

const adminUser = { id: 1, role: "admin" };
const communityManager = { id: 2, role: "community-manager" };
const assistant = { id: 4, role: "assistant" };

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

describe("editor", () => {
  it("also allows the assistant, which isn't a manager", () => {
    expect(editor(as(communityManager))).toBe(true);
    expect(editor(as(assistant))).toBe(true);
    expect(manager(as(assistant))).toBe(false);
    expect(editor(as({ id: 3, role: "organiser" }))).toBe(false);
    expect(editor(as(null))).toBe(false);
  });
});

describe("adminOrSelfUnlessAssistant", () => {
  it("doesn't let an assistant change its own account", () => {
    expect(adminOrSelfUnlessAssistant(as(assistant))).toBe(false);
    expect(adminOrSelfUnlessAssistant(as(adminUser))).toBe(true);
    expect(adminOrSelfUnlessAssistant(as(communityManager))).toEqual({
      id: { equals: 2 },
    });
  });
});

describe("editorOrPublished", () => {
  it("only shows drafts to people who can edit", () => {
    const published = { _status: { equals: "published" } };
    expect(editorOrPublished(as(communityManager))).toBe(true);
    expect(editorOrPublished(as(assistant))).toBe(true);
    expect(editorOrPublished(as({ id: 3, role: "organiser" }))).toEqual(
      published,
    );
    expect(editorOrPublished(as(null))).toEqual(published);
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
