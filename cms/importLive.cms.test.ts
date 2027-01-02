// Checks the import of the live website, against a real database. Run with `npm run test:cms`.
import config from "@payload-config";
import { getPayload, type Payload } from "payload";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { addLive } from "./import/addLive";
import type { LiveDoc } from "./import/convertLive";
import { linkTo, paragraph, richText } from "./pageContents/richText";
import type { CollectionWithPages } from "./pagePaths";

let payload: Payload;

const both = (text: string) => ({ nl: `${text} nl`, en: `${text} en` });

// Ids that don't exist in the test database
const cafe: LiveDoc = {
  id: 9001,
  name: "Afvalpaleis (elektra)",
  slug: "afvalpaleis-(elektra)",
  doRepair: both("Lamps"),
  closedText: { nl: "", en: "" },
  address: "Main street 1",
  city: "Amsterdam",
  district: "Centrum",
  latitude: 52.37,
  longitude: 4.88,
  openingTimes: [
    {
      id: "6b3271eb7bd42bd681829018",
      rrule: "FREQ=WEEKLY;BYDAY=TU",
      startTime: "10:00",
      endTime: "12:00",
    },
  ],
  verified: true,
  _status: "published",
};

const festival: LiveDoc = {
  id: 9002,
  name: "Festival",
  slug: "other-slug",
  dates: [{ id: "6b327243b3d0dbc305b554c6", date: "2027-01-24T12:00:00.000Z" }],
  startTime: "14:00",
  endTime: "16:00",
  location: "Place",
  address: "Main street 2",
  city: "Amsterdam",
  district: "Noord",
  description: both("Description"),
  _status: "published",
};

type Target = [CollectionWithPages, number];

const createPage = (id: number, slug: string, targets: Target[]): LiveDoc => {
  const getText = (locale: string) =>
    richText(
      paragraph(
        `Text ${locale}`,
        ...targets.map(([collection, id]) =>
          linkTo(`${collection} ${locale}`, collection, id),
        ),
      ),
    );
  return {
    id,
    slug,
    title: both(slug),
    description: both("Description"),
    content: [
      {
        id: `block-${id}`,
        blockType: "text",
        text: { nl: getText("nl"), en: getText("en") },
      },
    ],
    _status: "published",
  };
};

const find = async (collection: CollectionWithPages, slug: string) => {
  const { docs } = await payload.find({
    collection,
    depth: 0,
    locale: "all",
    overrideAccess: true,
    where: { slug: { equals: slug } },
  });
  // With all languages the types aren't right
  return docs[0] as unknown as LiveDoc | undefined;
};

/** What the links in the text of a page refer to */
const getLinks = (page: LiveDoc | undefined, locale: "nl" | "en") => {
  type Node = { type: string; fields: { doc: unknown } };
  type Block = {
    text: Record<string, { root: { children: { children: Node[] }[] } }>;
  };
  const [block] = page!.content as Block[];
  return block.text[locale].root.children[0].children
    .filter(({ type }) => type === "link")
    .map(({ fields }) => fields.doc);
};

beforeAll(async () => {
  payload = await getPayload({ config });
  payload.logger.level = "silent";
}, 60_000);

beforeEach(async () => {
  for (const collection of [
    "redirects",
    "pages",
    "festivals",
    "cafes",
  ] as const)
    await payload.delete({ collection, overrideAccess: true, where: {} });
});

afterAll(() => payload?.destroy());

describe("addLive", () => {
  it("publishes everything in both languages, with the same slugs", async () => {
    const sendEmail = vi.spyOn(payload, "sendEmail");
    const results = await addLive(payload, {
      cafes: [cafe],
      festivals: [festival],
      pages: [createPage(9003, "one", [])],
    });
    expect(results.cafes.failed).toEqual([]);
    expect(results.festivals.failed).toEqual([]);
    expect(results.pages.failed).toEqual([]);

    const { id: _, openingTimes, ...rest } = cafe;
    const [{ id: __, ...openingTime }] = openingTimes as { id: string }[];
    expect(await find("cafes", cafe.slug)).toMatchObject({
      ...rest,
      openingTimes: [openingTime],
    });
    expect(await find("festivals", festival.slug)).toMatchObject({
      description: both("Description"),
      _status: "published",
    });
    expect(await find("pages", "one")).toMatchObject({
      title: both("one"),
      content: [{ text: { nl: {}, en: {} } }],
      _status: "published",
    });

    expect(sendEmail).not.toHaveBeenCalled();
    const { totalDocs } = await payload.count({ collection: "redirects" });
    expect(totalDocs).toBe(0);
  });

  it("links to the documents in this database, also between pages", async () => {
    const targets: Target[] = [
      ["cafes", cafe.id],
      ["festivals", festival.id],
    ];
    const { pages } = await addLive(payload, {
      cafes: [cafe],
      festivals: [festival],
      pages: [
        createPage(9003, "one", [["pages", 9004], ...targets]),
        createPage(9004, "two", [["pages", 9003]]),
      ],
    });
    expect(pages).toMatchObject({ added: ["one", "two"], removedLinks: [] });

    const one = await find("pages", "one");
    const two = await find("pages", "two");
    for (const locale of ["nl", "en"] as const) {
      expect(getLinks(one, locale)).toEqual([
        { relationTo: "pages", value: two!.id },
        { relationTo: "cafes", value: (await find("cafes", cafe.slug))!.id },
        {
          relationTo: "festivals",
          value: (await find("festivals", festival.slug))!.id,
        },
      ]);
      expect(getLinks(two, locale)).toEqual([
        { relationTo: "pages", value: one!.id },
      ]);
    }
  });

  it("skips what's already there, but links to it", async () => {
    const first = { cafes: [cafe], festivals: [], pages: [] };
    await addLive(payload, first);
    const { cafes, pages } = await addLive(payload, {
      ...first,
      cafes: [{ ...cafe, name: "Changed" }],
      pages: [createPage(9003, "one", [["cafes", cafe.id]])],
    });
    expect(cafes).toMatchObject({ added: [], skipped: [cafe.slug] });
    expect(pages).toMatchObject({ added: ["one"], removedLinks: [] });
    const saved = await find("cafes", cafe.slug);
    expect(saved!.name).toBe(cafe.name);
    expect(getLinks(await find("pages", "one"), "nl")).toEqual([
      { relationTo: "cafes", value: saved!.id },
    ]);
  });

  it("reports what can't be published, and imports the rest without links to it", async () => {
    const broken = createPage(9004, "broken", []);
    const { cafes, pages } = await addLive(payload, {
      cafes: [{ ...cafe, doRepair: { nl: "Lampen", en: null } }],
      festivals: [],
      pages: [
        createPage(9003, "one", [["pages", 9004]]),
        { ...broken, title: { nl: "Alleen Nederlands" } },
      ],
    });
    expect(cafes).toMatchObject({ added: [], failed: [{ slug: cafe.slug }] });
    expect(pages).toMatchObject({
      added: ["one"],
      failed: [{ slug: "broken" }],
      removedLinks: [{ slug: "one", links: ["pages nl", "pages en"] }],
    });
    // Nothing unfinished stays behind, otherwise the next import skips it
    expect(await find("cafes", cafe.slug)).toBeUndefined();
    expect(await find("pages", "broken")).toBeUndefined();
    expect(getLinks(await find("pages", "one"), "nl")).toEqual([]);
  });
});
