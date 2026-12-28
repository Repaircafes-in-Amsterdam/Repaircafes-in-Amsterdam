// Checks which drafts can be saved, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, type Payload, type ValidationError } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Cafe } from "./payload-types";

let payload: Payload;

let count = 0;

const create = (data: Partial<Cafe>) =>
  payload.create({
    collection: "cafes",
    draft: true,
    overrideAccess: true,
    // The slug is generated from the name and has to be unique
    data: { name: `Draft ${++count}`, slug: "", ...data, _status: "draft" },
  });

const update = (id: number, data: Partial<Cafe>) =>
  payload.update({
    collection: "cafes",
    id,
    draft: true,
    overrideAccess: true,
    data: { ...data, _status: "draft" },
  });

const getInvalidFields = async (saving: Promise<unknown>) => {
  const error = await saving.then(
    () => undefined,
    (reason: ValidationError) => reason,
  );
  return error?.data.errors.map(({ path }) => path);
};

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
}, 60_000);

afterAll(() => payload?.destroy());

describe("a draft", () => {
  it("can be incomplete", async () => {
    const { id } = await create({ email: "", website: "" });
    await expect(update(id, { website: null })).resolves.toBeTruthy();
  });

  it("can't have invalid links, email addresses or postcodes", async () => {
    const invalid = {
      orgPage: "https://www.repaircafe.org/",
      postcode: "1012",
      email: "example",
      website: "example",
      instagram: "@example",
      facebook: "https://example.com/facebook",
    };
    const { id } = await create({});
    const fields = Object.keys(invalid).sort();
    expect((await getInvalidFields(create(invalid)))?.sort()).toEqual(fields);
    expect((await getInvalidFields(update(id, invalid)))?.sort()).toEqual(
      fields,
    );
  });

  it("can keep an older mistake", async () => {
    const { id } = await create({});
    // Straight into the database, like from before this was checked
    await payload.db.updateOne({
      collection: "cafes",
      id,
      data: { website: "example" },
    });
    const { docs } = await payload.db.findVersions({
      collection: "cafes",
      where: { parent: { equals: id } },
    });
    await payload.db.updateVersion({
      collection: "cafes",
      id: docs[0].id,
      versionData: {
        ...docs[0],
        version: { ...docs[0].version, website: "example" },
      },
    });
    const saved = await update(id, { address: "Main street 1" });
    expect(saved.website).toBe("example");
    expect(await getInvalidFields(update(id, { website: "other" }))).toEqual([
      "website",
    ]);
  });
});
