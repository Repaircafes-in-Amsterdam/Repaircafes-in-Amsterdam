import type { FieldHook, PayloadRequest, TextField } from "payload";
import { editorOrOwnField } from "../access";
import type { Cafe } from "../payload-types";
import { formatDay, getToday, toDay } from "../utils/today";

type Published = Pick<Cafe, "id" | "_status" | "startDate" | "endDate">;

export function describeWebsiteStatus(
  published: Omit<Published, "id"> | undefined,
  hasDraft: boolean,
  language: string,
  today: Temporal.PlainDate,
): string {
  const isDutch = language === "nl";
  if (published?._status !== "published")
    return isDutch ? "Nee, niet gepubliceerd" : "No, not published";

  const start = published.startDate && toDay(published.startDate);
  if (start && Temporal.PlainDate.compare(today, start) < 0)
    return isDutch
      ? `Nee, start op ${formatDay(start, "nl")}`
      : `No, starts on ${formatDay(start, "en-GB")}`;

  const end = published.endDate && toDay(published.endDate);
  if (end && Temporal.PlainDate.compare(today, end) > 0)
    return isDutch
      ? `Nee, gestopt na ${formatDay(end, "nl")}`
      : `No, stopped after ${formatDay(end, "en-GB")}`;

  const until = !end
    ? ""
    : isDutch
      ? `, tot en met ${formatDay(end, "nl")}`
      : `, until ${formatDay(end, "en-GB")}`;
  const draft = !hasDraft
    ? ""
    : isDutch
      ? " (met ongepubliceerde wijzigingen)"
      : " (with unpublished changes)";
  return (isDutch ? "Ja" : "Yes") + until + draft;
}

// The admin shows the latest draft, so what's published has to be looked up.
// Straight from the database, otherwise this would run the hook below again.
async function findPublished(
  req: PayloadRequest,
  id?: Cafe["id"],
): Promise<Published[]> {
  const { docs } = await req.payload.db.find<Published>({
    collection: "cafes",
    limit: 0,
    pagination: false,
    req,
    where: id === undefined ? {} : { id: { equals: id } },
  });
  return docs;
}

const canRead = editorOrOwnField("cafes");

const describe: FieldHook<Cafe> = async ({ data, findMany, req }) => {
  if (!data?.id || !(await canRead({ id: data.id, req }))) return undefined;

  // One query for a whole list
  let list: Promise<Published[]>;
  if (findMany) {
    req.context.publishedCafes ??= findPublished(req);
    list = req.context.publishedCafes as Promise<Published[]>;
  } else {
    list = findPublished(req, data.id);
  }
  const published = (await list).find(({ id }) => id === data.id);
  return describeWebsiteStatus(
    published,
    data._status === "draft",
    req.i18n?.language ?? "nl",
    getToday(),
  );
};

// Calculated, not stored. The list shows it as an icon with a note, the form as text.
export const websiteStatus: TextField = {
  name: "websiteStatus",
  type: "text",
  virtual: true,
  label: { nl: "Op de website", en: "On the website" },
  access: { read: canRead },
  admin: {
    position: "sidebar",
    readOnly: true,
    // There's nothing to tell while adding one
    condition: (_, __, { operation }) => operation !== "create",
    disableListFilter: true,
    components: { Cell: "/cms/components/WebsiteStatusCell" },
  },
  hooks: { afterRead: [describe] },
};
