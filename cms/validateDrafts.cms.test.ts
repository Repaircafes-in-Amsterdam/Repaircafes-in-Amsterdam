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

  const save = (rows: Partial<Cafe["openingTimes"][number]>[]) =>
    create({ openingTimes: rows as Cafe["openingTimes"] });

  it("can't have invalid times, dates or coordinates", async () => {
    expect(
      await getInvalidFields(
        save([
          { startTime: "10:00", endTime: "12:00" },
          { startTime: "half ten", endTime: "25:00" },
          { startTime: "12:00", endTime: "10:00" },
        ]),
      ),
    ).toEqual([
      "openingTimes.1.startTime",
      "openingTimes.1.endTime",
      "openingTimes.2.endTime",
    ]);
    expect(
      await getInvalidFields(
        create({
          latitude: 4.88,
          extraDates: [{ date: "2027-01-05T12:00:00.000Z", startTime: "25" }],
          startDate: "2027-02-01T12:00:00.000Z",
          endDate: "2027-01-01T12:00:00.000Z",
        }),
      ),
    ).toEqual(["latitude", "extraDates.0.startTime", "endDate"]);
  });

  it("gets its times corrected", async () => {
    const { openingTimes } = await save([{ startTime: "9.30", endTime: "13" }]);
    expect(openingTimes[0]).toMatchObject({
      startTime: "09:30",
      endTime: "13:00",
    });
  });

  it("can have only a start time", async () => {
    const { openingTimes } = await save([{ startTime: "10:00" }]);
    expect(openingTimes[0].startTime).toBe("10:00");
  });

  it("can't get an end time before a changed start time", async () => {
    const { id, openingTimes } = await save([
      { startTime: "10:00", endTime: "12:00" },
    ]);
    expect(
      await getInvalidFields(
        update(id, {
          openingTimes: [{ ...openingTimes[0], startTime: "13:00" }],
        }),
      ),
    ).toEqual(["openingTimes.0.endTime"]);
  });

  it("is checked together with what's already saved", async () => {
    const { id } = await create({
      startDate: "2027-01-01T12:00:00.000Z",
      endDate: "2027-02-01T12:00:00.000Z",
    });
    expect(
      await getInvalidFields(
        update(id, { startDate: "2027-03-01T12:00:00.000Z" }),
      ),
    ).toEqual(["endDate"]);
  });

  describe("with an older mistake", () => {
    // Straight into the database, like from before this was checked
    const saveMistake = async (
      id: number,
      change: (cafe: Cafe) => Partial<Cafe>,
    ) => {
      const cafe = await payload.db.findOne<Cafe>({
        collection: "cafes",
        where: { id: { equals: id } },
      });
      await payload.db.updateOne({
        collection: "cafes",
        id,
        data: change(cafe!),
      });
      const { docs } = await payload.db.findVersions<Cafe>({
        collection: "cafes",
        where: { parent: { equals: id }, latest: { equals: true } },
      });
      const [version] = docs;
      await payload.db.updateVersion({
        collection: "cafes",
        id: version.id,
        versionData: {
          ...version,
          version: { ...version.version, ...change(version.version) },
        },
      });
    };

    it("can still be saved, unless it's another mistake", async () => {
      const { id } = await create({});
      await saveMistake(id, () => ({ website: "example" }));
      const saved = await update(id, { address: "Main street 1" });
      expect(saved.website).toBe("example");
      expect(await getInvalidFields(update(id, { website: "other" }))).toEqual([
        "website",
      ]);
    });

    it("can have its rows in another order", async () => {
      const { id } = await save([{ startTime: "10:00" }, {}]);
      await saveMistake(id, ({ openingTimes }) => ({
        openingTimes: openingTimes.map((row) =>
          row.startTime ? { ...row, startTime: "late" } : row,
        ),
      }));
      const { openingTimes } = await payload.findByID({
        collection: "cafes",
        id,
        draft: true,
        overrideAccess: true,
      });
      expect(openingTimes[0].startTime).toBe("late");
      const saved = await update(id, {
        openingTimes: openingTimes.toReversed(),
      });
      expect(saved.openingTimes[1].startTime).toBe("late");
    });
  });
});
