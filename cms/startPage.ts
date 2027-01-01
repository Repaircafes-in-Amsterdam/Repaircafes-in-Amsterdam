// What the start page of the admin shows, see cms/components/StartPage.tsx
import type { Payload, TypedUser } from "payload";
import getTimeRange from "@/app/utils/getTimeRange";
import { getOwnIds } from "./access";
import { approvalOptions } from "./fields/approval";
import { describeWebsiteStatus } from "./fields/websiteStatus";
import { type OrganisedCollection, organisedCollections } from "./pagePaths";
import type { Cafe, Festival } from "./payload-types";
import isActive from "./utils/isActive";
import { previewOpenings } from "./utils/previewOpenings";
import { splitWebsiteStatus } from "./utils/splitWebsiteStatus";
import { formatDay, toDay } from "./utils/today";

export type Language = "nl" | "en";

export type Status = {
  label: string;
  tone: "neutral" | "ok" | "info" | "warn";
};

export type OwnItem = {
  id: number;
  name: string;
  statuses: Status[];
  /** Feedback of a community manager, while it still has to be changed */
  message?: string;
  /** Like "di 5 jan, 10:00 - 12:00". The last date of a festival that's over. */
  date?: string;
  isOver: boolean;
};

// Without the other fields, since some of those are calculated for every Repair Café
const COMMON_FIELDS = {
  name: true,
  approval: true,
  approvalMessage: true,
  _status: true,
} as const;
const FIELDS = {
  cafes: {
    ...COMMON_FIELDS,
    openingTimes: true,
    closedDuring: true,
    closedPeriods: true,
    extraDates: true,
    startDate: true,
    endDate: true,
  },
  festivals: { ...COMMON_FIELDS, dates: true, startTime: true, endTime: true },
} as const;

type Approvable = Pick<Cafe | Festival, "approval" | "_status">;

// Either of them, the fields the other one has are just empty
type OwnDocument = Pick<Cafe, "id" | keyof typeof COMMON_FIELDS> &
  Partial<
    Pick<Cafe, keyof typeof FIELDS.cafes> &
      Pick<Festival, keyof typeof FIELDS.festivals>
  >;

const isPublished = ({ _status }: Approvable) => _status === "published";

const getDays = ({ dates }: OwnDocument) =>
  (dates ?? [])
    // Drafts can have rows that aren't filled in yet
    .flatMap(({ date }) => (date ? [toDay(date)] : []))
    .sort(Temporal.PlainDate.compare);

const isUpcoming = (today: Temporal.PlainDate) => (day: Temporal.PlainDate) =>
  Temporal.PlainDate.compare(day, today) >= 0;

function describeNextOpening(
  cafe: OwnDocument,
  language: Language,
  today: Temporal.PlainDate,
): string | undefined {
  const next = previewOpenings(cafe, language, today).openings.find(
    ({ closedCause }) => !closedCause,
  );
  return next && `${next.shortDay}, ${next.time}`;
}

/** The next date, or the last one when they're all over. */
function describeFestivalDate(
  festival: OwnDocument,
  language: Language,
  today: Temporal.PlainDate,
): string | undefined {
  const days = getDays(festival);
  const day = days.find(isUpcoming(today)) ?? days.at(-1);
  if (!day) return undefined;
  const text = formatDay(day, language === "nl" ? "nl" : "en-GB", {
    weekday: "short",
    month: "short",
    year: day.year < today.year ? "numeric" : undefined,
  });
  return `${text}, ${getTimeRange(festival)}`;
}

const OVER: Record<Language, Status> = {
  nl: { label: "Voorbij", tone: "neutral" },
  en: { label: "Over", tone: "neutral" },
};

function describeWebsite(
  published: Pick<Cafe, "_status" | "startDate" | "endDate">,
  language: Language,
  today: Temporal.PlainDate,
): Status {
  const { isOnWebsite, note } = splitWebsiteStatus(
    describeWebsiteStatus(published, false, language, today),
  );
  return isOnWebsite
    ? {
        label: { nl: "Op de website", en: "On the website" }[language],
        tone: "ok",
      }
    : // Like "Start op 5 januari 2027"
      { label: note.charAt(0).toUpperCase() + note.slice(1), tone: "neutral" };
}

/** What's going on with what isn't on the website yet, if there's anything. */
function describeDraft(
  draft: Approvable,
  hasPublished: boolean,
  language: Language,
): Status | undefined {
  const approval = approvalOptions.find(
    ({ value }) => value === draft.approval,
  );
  if (approval)
    return {
      label: approval.label[language],
      tone: approval.value === "submitted" ? "info" : "warn",
    };
  if (isPublished(draft)) return undefined;
  const label = hasPublished
    ? { nl: "Wijzigingen niet ingediend", en: "Changes not submitted" }
    : { nl: "Concept", en: "Draft" };
  return { label: label[language], tone: "neutral" };
}

/**
 * What someone still has to do comes first, and festivals that are over last. Except when those were
 * sent back, since there's still feedback to read.
 */
function getOrder(draft: Approvable, isOver: boolean): number {
  if (draft.approval === "sent-back") return 0;
  if (isOver) return 4;
  if (draft.approval === "submitted") return 2;
  return isPublished(draft) ? 3 : 1;
}

/**
 * The Repair Cafés or festivals someone organises. Festivals that are over come last, since those only
 * need new dates to be used again.
 */
export async function getOwnItems(
  payload: Payload,
  user: TypedUser,
  collection: OrganisedCollection,
  language: Language,
  today: Temporal.PlainDate,
): Promise<OwnItem[]> {
  const find = async (draft: boolean) => {
    const { docs } = await payload.find({
      collection,
      depth: 0,
      draft,
      joins: false,
      overrideAccess: false,
      pagination: false,
      select: FIELDS[collection],
      sort: "name",
      user,
      where: { id: { in: getOwnIds(user, collection) } },
    });
    return docs as OwnDocument[];
  };
  const [latest, website] = await Promise.all([find(true), find(false)]);

  const isOver = (doc: OwnDocument) => {
    const days = getDays(doc);
    return days.length > 0 && !days.some(isUpcoming(today));
  };

  return latest
    .map((draft) => {
      const published = website.find(
        (doc) => doc.id === draft.id && isPublished(doc),
      );
      // What visitors see. When that's over the draft can have new dates.
      const current = published && !isOver(published) ? published : undefined;
      return { draft, published, current, isOver: !current && isOver(draft) };
    })
    .sort((a, b) => getOrder(a.draft, a.isOver) - getOrder(b.draft, b.isOver))
    .map(({ draft, published, current, isOver }) => ({
      id: draft.id,
      name: draft.name,
      // Something can be on the website and also have changes that aren't, so these can be two
      statuses: [
        isOver
          ? OVER[language]
          : current && describeWebsite(current, language, today),
        describeDraft(draft, Boolean(published), language),
      ].filter((status) => status !== undefined),
      message:
        (draft.approval === "sent-back" && draft.approvalMessage) || undefined,
      date: (collection === "cafes"
        ? describeNextOpening
        : describeFestivalDate)(current ?? draft, language, today),
      isOver,
    }));
}

export type WaitingItem = {
  collection: OrganisedCollection;
  id: number;
  name: string;
  /** Not on the website yet, instead of changes */
  isNew: boolean;
  organisers: string[];
  updatedAt: string;
};

/** What organisers submitted for approval, the last changed first. Only for managers. */
export async function getWaiting(payload: Payload): Promise<WaitingItem[]> {
  const lists = await Promise.all(
    organisedCollections.map(async (collection) => {
      const { docs } = await payload.find({
        collection,
        // For the names of the organisers
        depth: 1,
        draft: true,
        pagination: false,
        populate: { users: { name: true } },
        select: { name: true, organisers: true, updatedAt: true },
        where: { approval: { equals: "submitted" } },
      });
      const { docs: published } = await payload.find({
        collection,
        depth: 0,
        joins: false,
        pagination: false,
        select: { name: true },
        where: {
          id: { in: docs.map(({ id }) => id) },
          _status: { equals: "published" },
        },
      });
      return docs.map(({ id, name, organisers, updatedAt }) => ({
        collection,
        id,
        name,
        isNew: !published.some((doc) => doc.id === id),
        organisers: (organisers?.docs ?? []).flatMap((user) =>
          typeof user === "object" ? [user.name] : [],
        ),
        updatedAt,
      }));
    }),
  );
  return lists.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

type Named = Pick<Cafe | Festival, "id" | "name">;

/** So managers know who to invite. Without what stopped or is over. Only for managers. */
export async function getWithoutOrganiser(
  payload: Payload,
  today: Temporal.PlainDate,
): Promise<Record<OrganisedCollection, Named[]>> {
  const options = {
    depth: 0,
    draft: true,
    pagination: false,
    sort: "name",
  } as const;
  const [cafes, festivals] = await Promise.all([
    payload.find({
      ...options,
      collection: "cafes",
      select: { name: true, organisers: true, endDate: true },
    }),
    payload.find({
      ...options,
      collection: "festivals",
      select: { name: true, organisers: true },
      where: { "dates.date": { greater_than_equal: today.toString() } },
    }),
  ]);
  const isWithout = ({ organisers }: Pick<Cafe | Festival, "organisers">) =>
    !organisers?.docs?.length;
  return {
    // Also the ones that still have to start
    cafes: cafes.docs.filter(
      (cafe) => isWithout(cafe) && isActive({ endDate: cafe.endDate }, today),
    ),
    festivals: festivals.docs.filter(isWithout),
  };
}
