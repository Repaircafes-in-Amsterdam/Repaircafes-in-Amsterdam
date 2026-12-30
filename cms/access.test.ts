import type { AccessArgs } from "payload";
import { describe, expect, it } from "vitest";
import {
  admin,
  editor,
  editorOrPublished,
  getOwnIds,
  manager,
  managerOrSelfField,
  onlyOwnForOrganisers,
  readFestivals,
  readUsers,
  updateUsers,
} from "./access";

const as = (
  user: { id: number; role: string; [key: string]: unknown } | null,
) => ({ req: { user } }) as unknown as AccessArgs;

const adminUser = { id: 1, role: "admin" };
const communityManager = { id: 2, role: "community-manager" };
const organiser = { id: 3, role: "organiser", cafes: [7, 8], festivals: [] };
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

describe("getOwnIds", () => {
  it("works with ids and whole documents", () => {
    expect(getOwnIds(organiser, "cafes")).toEqual([7, 8]);
    expect(getOwnIds({ ...organiser, cafes: [{ id: 7 }] }, "cafes")).toEqual([
      7,
    ]);
    expect(getOwnIds(communityManager, "cafes")).toEqual([]);
    expect(getOwnIds(null, "cafes")).toEqual([]);
  });
});

describe("organisers", () => {
  const published = { _status: { equals: "published" } };

  it("also see their own drafts", async () => {
    expect(await readFestivals(as(organiser))).toEqual(published);
    expect(await readFestivals(as({ ...organiser, festivals: [5] }))).toEqual({
      or: [{ id: { in: [5] } }, published],
    });
    expect(await readFestivals(as({ ...assistant, festivals: [5] }))).toBe(
      true,
    );
    expect(await readFestivals(as(null))).toEqual(published);
  });

  it("only get their own in the lists of the admin", () => {
    const filter = onlyOwnForOrganisers("cafes");
    expect(filter(as(organiser))).toEqual({ id: { in: [7, 8] } });
    expect(filter(as({ ...communityManager, cafes: [7] }))).toBeNull();
  });
});

describe("readUsers", () => {
  it("gives admins access to everyone, and visitors to nobody", () => {
    expect(readUsers(as(adminUser))).toBe(true);
    expect(readUsers(as(null))).toBe(false);
  });

  it("limits organisers to themselves and their fellow organisers", () => {
    expect(readUsers(as(organiser))).toEqual({
      or: [{ id: { equals: 3 } }, { cafes: { in: [7, 8] } }],
    });
    expect(readUsers(as({ id: 3, role: "organiser" }))).toEqual({
      or: [{ id: { equals: 3 } }],
    });
  });

  it("limits an assistant to its own account", () => {
    expect(readUsers(as({ ...assistant, cafes: [7] }))).toEqual({
      id: { equals: 4 },
    });
  });
});

describe("updateUsers", () => {
  it("lets community managers change organisers, and nobody else", () => {
    expect(updateUsers(as(communityManager))).toEqual({
      or: [{ id: { equals: 2 } }, { role: { equals: "organiser" } }],
    });
  });

  it("limits organisers to their own account", () => {
    expect(updateUsers(as(organiser))).toEqual({ id: { equals: 3 } });
  });

  it("doesn't let an assistant change its own account", () => {
    expect(updateUsers(as(assistant))).toBe(false);
    expect(updateUsers(as(null))).toBe(false);
    expect(updateUsers(as(adminUser))).toBe(true);
  });
});

describe("managerOrSelfField", () => {
  const read = (user: Parameters<typeof as>[0], id?: number) =>
    managerOrSelfField({ ...as(user), id });

  // The form of an account only passes the id, not the document
  it("shows people their own, and managers everyone's", () => {
    expect(read(organiser, 3)).toBe(true);
    expect(read(organiser, 5)).toBe(false);
    expect(read(communityManager, 5)).toBe(true);
  });

  it("refuses filtering, which has no id", () => {
    expect(read(organiser)).toBe(false);
    expect(read(null)).toBe(false);
  });
});
