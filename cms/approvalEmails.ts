import type { PayloadRequest, Where } from "payload";
import { getAdminUrl, getOrigin, getTitle, sendLines } from "./email";
import { type CollectionWithPages, getPagePath } from "./pagePaths";
import type { Cafe, Festival, User } from "./payload-types";
import isActive from "./utils/isActive";
import { getToday } from "./utils/today";

export type ApprovalEvent = {
  type: "submitted" | "approved" | "sent-back";
  /** Whether it's about something that isn't on the website yet, instead of changes */
  isNew: boolean;
};

// In both languages, since we don't know the one of who gets it: Payload only keeps that in a cookie
const LANGUAGES = ["nl", "en"] as const;

const TEXTS = {
  nl: {
    changesTo: (title: string) => `wijzigingen aan ${title}`,
    theChangesTo: (title: string) => `de wijzigingen aan ${title}`,
    submitted: {
      subject: "Ter goedkeuring",
      intro: (who: string, what: string) =>
        `${who} heeft ${what} ingediend ter goedkeuring. Bekijk het, en publiceer het of stuur commentaar:`,
    },
    approved: {
      subject: "Goedgekeurd",
      intro: (who: string, what: string) =>
        `${who} heeft ${what} goedgekeurd en gepubliceerd:`,
    },
    "sent-back": {
      subject: "Nog aanpassen",
      intro: (who: string, what: string) =>
        `${who} heeft ${what} nog niet goedgekeurd, met dit commentaar:`,
    },
    resubmit: "Pas het hier aan, en dien het daarna opnieuw in:",
    reply: (who: string) =>
      `Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar ${who}.`,
  },
  en: {
    changesTo: (title: string) => `changes to ${title}`,
    theChangesTo: (title: string) => `the changes to ${title}`,
    submitted: {
      subject: "For approval",
      intro: (who: string, what: string) =>
        `${who} submitted ${what} for approval. Check it, and publish it or send feedback:`,
    },
    approved: {
      subject: "Approved",
      intro: (who: string, what: string) =>
        `${who} approved and published ${what}:`,
    },
    "sent-back": {
      subject: "Needs changes",
      intro: (who: string, what: string) =>
        `${who} didn't approve ${what} yet, with this feedback:`,
    },
    resubmit: "Change it here, and submit it again after that:",
    reply: (who: string) =>
      `Do you have a question? Reply to this email, your answer goes to ${who}.`,
  },
};

/** Only people who use their account, so not who's still invited. */
async function findUsers(req: PayloadRequest, where: Where): Promise<User[]> {
  const { docs } = await req.payload.find({
    collection: "users",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    where: { and: [where, { invitedUntil: { exists: false } }] },
  });
  return docs;
}

/** Everyone who can approve it: all community managers, or the admins when there are none. */
async function findManagers(req: PayloadRequest): Promise<User[]> {
  const managers = await findUsers(req, {
    role: { equals: "community-manager" },
  });
  return managers.length
    ? managers
    : findUsers(req, { role: { equals: "admin" } });
}

/** An email that can't be sent doesn't undo what someone did, so that's only logged. */
export async function sendApprovalEmails(
  req: PayloadRequest,
  collection: CollectionWithPages,
  { type, isNew }: ApprovalEvent,
  doc: Cafe | Festival,
  message?: string,
) {
  const { payload, user } = req;
  const logError = (err: unknown) =>
    payload.logger.error({ err, msg: `Couldn't send an email (${type})` });
  if (!user) return;

  try {
    const who = user.name || user.email;
    const recipients = await (type === "submitted"
      ? findManagers(req)
      : findUsers(req, { [collection]: { in: [doc.id] } }));

    const editUrl = `${getAdminUrl(req)}/collections/${collection}/${doc.id}`;
    // Outside its start and end date it has no page yet
    const link =
      type === "approved" &&
      (collection === "festivals" || isActive(doc as Cafe, getToday()))
        ? getOrigin(req) + getPagePath(collection, doc.slug)
        : editUrl;

    const inBoth = (
      getText: (texts: (typeof TEXTS)["nl"], language: "nl" | "en") => string,
    ) => LANGUAGES.map((language) => getText(TEXTS[language], language));
    const subject = inBoth((t) => t[type].subject).join(" / ");
    // The message and the link only once
    const lines = [
      ...inBoth((t, language) => {
        const title = getTitle(collection, doc.name, language);
        if (isNew) return t[type].intro(who, title);
        const describe = type === "submitted" ? t.changesTo : t.theChangesTo;
        return t[type].intro(who, describe(title));
      }),
      ...(type === "sent-back"
        ? [message ?? "", ...inBoth((t) => t.resubmit)]
        : []),
      link,
      ...inBoth((t) => t.reply(who)),
    ];

    // Separately, so they don't get each other's address
    const results = await Promise.allSettled(
      recipients
        // Who does it can be an organiser too
        .filter(({ id }) => id !== user.id)
        .map(({ name, email }) =>
          sendLines(
            req,
            email,
            `${subject}: ${getTitle(collection, doc.name, "nl")}`,
            [`Hallo / Hi ${name},`, ...lines],
            link,
            user.email,
          ),
        ),
    );
    for (const result of results)
      if (result.status === "rejected") logError(result.reason);
  } catch (err) {
    logError(err);
  }
}
