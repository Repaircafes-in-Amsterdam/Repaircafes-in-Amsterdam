// Checks that texts need a translation to be published, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import {
  createLocalReq,
  getPayload,
  type Payload,
  type ValidationError,
} from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Cafe, User } from "./payload-types";

type Locale = "nl" | "en";

let payload: Payload;
let count = 0;

const createDraft = (data: Partial<Cafe> = {}) =>
  payload.create({
    collection: "cafes",
    locale: "nl",
    draft: true,
    overrideAccess: true,
    data: {
      name: `Translated ${++count}`,
      slug: "",
      address: "Main street 1",
      city: "Amsterdam",
      district: "Centrum",
      latitude: 52.37,
      longitude: 4.88,
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      ],
      ...data,
      _status: "draft",
    },
  });

const saveDraft = (id: number, locale: Locale, data: Partial<Cafe>) =>
  payload.update({
    collection: "cafes",
    id,
    locale,
    draft: true,
    overrideAccess: true,
    data: { ...data, _status: "draft" },
  });

const publish = (id: number, locale: Locale, data: Partial<Cafe> = {}) =>
  payload.update({
    collection: "cafes",
    id,
    locale,
    overrideAccess: true,
    data: { ...data, _status: "published" },
  });

const getErrors = async (saving: Promise<unknown>) => {
  const error = await saving.then(
    () => undefined,
    (reason: ValidationError) => reason,
  );
  return error?.data.errors.map(({ label }) => label);
};

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
}, 60_000);

afterAll(() => payload?.destroy());

describe("publishing", () => {
  it("needs the texts in both languages", async () => {
    const { id } = await createDraft({ moreInfo: "Tekst", closedText: "Juli" });
    const errors = [
      "Meer informatie → Engelse vertaling ontbreekt",
      "Wanneer gesloten → Engelse vertaling ontbreekt",
    ];
    expect(await getErrors(publish(id, "nl"))).toEqual(errors);
    // Without a fallback to Dutch
    expect(await getErrors(publish(id, "en"))).toEqual(errors);
    // From the latest draft, and from what's sent along
    await saveDraft(id, "en", { moreInfo: "Text" });
    expect(await getErrors(publish(id, "nl"))).toEqual([errors[1]]);
    expect(
      await getErrors(publish(id, "en", { closedText: "July" })),
    ).toBeUndefined();
  });

  it("needs Dutch too", async () => {
    const { id } = await createDraft();
    await saveDraft(id, "en", { doRepair: "Bicycles" });
    expect(await getErrors(publish(id, "nl"))).toEqual([
      "Wat repareren jullie? → Nederlandse vertaling ontbreekt",
    ]);
  });

  it("doesn't need texts that are empty in both languages", async () => {
    const { id } = await createDraft({ moreInfo: "" });
    expect(await getErrors(publish(id, "nl"))).toBeUndefined();
  });

  it("can't remove one of the languages, except in a draft", async () => {
    const { id } = await createDraft({ moreInfo: "Tekst" });
    await publish(id, "en", { moreInfo: "Text" });
    const edit = { moreInfo: "" };
    expect(await getErrors(publish(id, "nl", edit))).toEqual([
      "Meer informatie → Nederlandse vertaling ontbreekt",
    ]);
    expect(await getErrors(saveDraft(id, "nl", edit))).toBeUndefined();
  });

  it("can be undone when a translation is missing", async () => {
    const { id } = await createDraft({ moreInfo: "Tekst" });
    await publish(id, "en", { moreInfo: "Text" });
    await saveDraft(id, "en", { moreInfo: "" });
    const unpublished = await payload.update({
      collection: "cafes",
      id,
      overrideAccess: true,
      data: { _status: "draft" },
    });
    expect(unpublished._status).toBe("draft");
  });

  it("of one language looks at the other one on the website", async () => {
    const { id } = await createDraft({ moreInfo: "Tekst" });
    await saveDraft(id, "en", { moreInfo: "Text" });
    const publishDutch = async () => {
      const req = await createLocalReq({ locale: "nl" }, payload);
      // Like the admin does
      req.query = { publishSpecificLocale: "nl" };
      return payload.update({
        collection: "cafes",
        id,
        locale: "nl",
        publishSpecificLocale: "nl",
        overrideAccess: true,
        req,
        data: { _status: "published" },
      });
    };
    expect(await getErrors(publishDutch())).toEqual([
      "Meer informatie → Engelse vertaling ontbreekt",
    ]);
    await publish(id, "nl");
    expect(await getErrors(publishDutch())).toBeUndefined();
  });

  it("an older version looks at the texts of that version", async () => {
    const { id } = await createDraft({ moreInfo: "Tekst" });
    await publish(id, "en", { moreInfo: "Text" });
    const { docs } = await payload.findVersions({
      collection: "cafes",
      overrideAccess: true,
      where: {
        parent: { equals: id },
        "version._status": { equals: "published" },
      },
    });
    await saveDraft(id, "en", { moreInfo: "" });
    await payload.restoreVersion({
      collection: "cafes",
      id: docs[0].id,
      overrideAccess: true,
    });
    const restored = await payload.findByID({
      collection: "cafes",
      id,
      locale: "en",
      overrideAccess: true,
    });
    expect(restored).toMatchObject({ moreInfo: "Text", _status: "published" });
  });

  it("also counts for festivals", async () => {
    const { id } = await payload.create({
      collection: "festivals",
      locale: "nl",
      draft: true,
      overrideAccess: true,
      data: {
        name: "Festival",
        slug: "",
        dates: [{ date: "2027-01-05T12:00:00.000Z" }],
        startTime: "10:00",
        endTime: "12:00",
        location: "Hall",
        address: "Main street 1",
        city: "Amsterdam",
        district: "Centrum",
        description: "Tekst",
        _status: "draft",
      },
    });
    const publishFestival = (description?: string) =>
      payload.update({
        collection: "festivals",
        id,
        locale: "en",
        overrideAccess: true,
        data: { description, _status: "published" },
      });
    expect(await getErrors(publishFestival())).toEqual([
      "Beschrijving → Engelse vertaling ontbreekt",
    ]);
    expect(await getErrors(publishFestival("Text"))).toBeUndefined();
  });
});

describe("the texts in all languages", () => {
  const find = (id: number, user?: Partial<User>) =>
    payload.findByID({
      collection: "cafes",
      id,
      draft: true,
      overrideAccess: false,
      user: user && { collection: "users", ...user },
    });

  it("are there for managers, from the latest draft", async () => {
    const { id } = await createDraft({ moreInfo: "Tekst", closedText: "Juli" });
    await saveDraft(id, "en", { closedText: "July" });
    const { translations } = await find(id, { id: 1, role: "admin" });
    expect(translations).toMatchObject({
      moreInfo: { nl: "Tekst" },
      closedText: { nl: "Juli", en: "July" },
    });
    expect(translations?.moreInfo.en ?? null).toBeNull();
  });

  it("include what's on the website, until it's taken off", async () => {
    const admin = { id: 1, role: "admin" } as const;
    const { id } = await createDraft({ moreInfo: "Tekst" });
    const getTexts = async () => (await find(id, admin)).translations?.moreInfo;
    expect(await getTexts()).not.toHaveProperty("published");

    await publish(id, "en", { moreInfo: "Text" });
    await saveDraft(id, "nl", { moreInfo: "Nieuw" });
    expect(await getTexts()).toEqual({
      nl: "Nieuw",
      en: "Text",
      published: { nl: "Tekst", en: "Text" },
    });
    await publish(id, "nl");
    expect(await getTexts()).toMatchObject({ published: { nl: "Nieuw" } });

    await payload.update({
      collection: "cafes",
      id,
      overrideAccess: true,
      data: { _status: "draft" },
    });
    expect(await getTexts()).not.toHaveProperty("published");
  });

  it("aren't there for visitors", async () => {
    const { id } = await createDraft();
    await publish(id, "nl");
    expect(await find(id)).not.toHaveProperty("translations");
  });
});
