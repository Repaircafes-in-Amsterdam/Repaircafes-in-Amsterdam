import "server-only";
import { draftMode, headers } from "next/headers";
import type { Where } from "payload";
import { cache } from "react";
import { PATH_HEADER } from "@/app/constants";
import { type CollectionWithPages, parsePagePath } from "@/cms/pagePaths";
import type { Cafe, Config, Festival } from "@/cms/payload-types";
import { getCms, getCmsLocale, hasDatabase } from "./database";

type Docs = { cafes: Cafe; festivals: Festival };

/** The address of the page that's open while previewing, see proxy.ts. Undefined for visitors. */
export async function getPreviewPath(): Promise<string | undefined> {
  if (!hasDatabase() || !(await draftMode()).isEnabled) return;
  return (await headers()).get(PATH_HEADER) ?? "";
}

const getUser = cache(async () => {
  const cms = await getCms();
  return (await cms.auth({ headers: await headers() })).user;
});

/**
 * The latest draft of the Repair Café or festival whose page is open. Undefined for everything else,
 * for visitors, and for users who can't read this draft.
 */
export const getPreview = cache(
  async <Collection extends CollectionWithPages>(
    collection: Collection,
    locale: Config["locale"],
  ): Promise<Docs[Collection] | undefined> => {
    const page = parsePagePath((await getPreviewPath()) ?? "");
    if (page?.collection !== collection) return;
    // Being in draft mode isn't enough, someone can log out after starting it
    const user = await getUser();
    if (!user) return;

    const cms = await getCms();
    const find = async (draft: boolean, where: Where) => {
      const { docs } = await cms.find({
        collection: collection as CollectionWithPages,
        depth: 0,
        draft,
        limit: 1,
        locale,
        // With the access rules of this user
        overrideAccess: false,
        user,
        // The user can read some of these, but they don't belong on the website
        select: {
          approval: false,
          approvalMessage: false,
          internal: false,
          organisers: false,
        },
        joins: false,
        where,
      });
      return docs[0] as Docs[Collection] | undefined;
    };
    const { slug } = page;
    let draft = await find(true, { slug: { equals: slug } });
    if (!draft) {
      // The draft can have another slug than the page that's on the website
      const published = await find(false, { slug: { equals: slug } });
      draft = published && (await find(true, { id: { equals: published.id } }));
    }
    if (!draft) return;
    const complete = collection === "cafes" ? completeCafe : completeFestival;
    // The slug of the open page, so links and the marker match with it
    return { ...draft, ...complete(draft as Cafe & Festival), slug };
  },
);

/** What the bar at the top of the page says about the preview. Undefined for visitors. */
export async function getPreviewBar(locale: string) {
  const path = await getPreviewPath();
  if (path === undefined) return;
  const page = parsePagePath(path);
  const preview =
    page && (await getPreview(page.collection, getCmsLocale(locale)));
  return { path, name: preview && (preview.name || preview.slug) };
}

// Drafts can miss everything that's required. Texts become empty and what can't be used is left out, so
// the website doesn't have to know about drafts.

const completeTexts = ({ name, address, city, district }: Cafe | Festival) => ({
  name: name ?? "",
  address: address ?? "",
  city: city ?? "",
  district: district ?? "",
});

const completeCafe = (cafe: Cafe) => ({
  ...completeTexts(cafe),
  openingTimes: (cafe.openingTimes ?? []).filter(
    ({ rrule, startTime, endTime }) => rrule && startTime && endTime,
  ),
});

const completeFestival = (festival: Festival) => ({
  ...completeTexts(festival),
  dates:
    festival.startTime && festival.endTime
      ? (festival.dates ?? []).filter(({ date }) => date)
      : [],
});
