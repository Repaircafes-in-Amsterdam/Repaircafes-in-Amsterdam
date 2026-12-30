import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeOperationHook,
  type PayloadRequest,
} from "payload";
import { isManager, isOrganiser } from "../access";
import { type ApprovalEvent, sendApprovalEmails } from "../approvalEmails";
import {
  type Approval,
  type ApprovalAction,
  MAX_MESSAGE_LENGTH,
} from "../fields/approval";
import { addLinks } from "../invite";
import type { CollectionWithPages } from "../pagePaths";

type Requested = {
  action?: ApprovalAction;
  message?: string;
  /** Restoring an older version as a draft doesn't say so in the data */
  isDraft: boolean;
  /**
   * By id. In here, since Payload copies the context when it saves several at the same time: what a hook
   * adds to that can get lost, but the copies share this.
   */
  events: Map<number | string | undefined, ApprovalEvent>;
};

const MESSAGES = {
  nl: {
    forbidden:
      "Alleen organisatoren dienen iets in ter goedkeuring, en alleen communitymanagers sturen het terug.",
    invalid:
      "Dit kan alleen voor één Repair Café of festival tegelijk, bij het opslaan van een concept.",
    noMessage: `Vul commentaar in, van maximaal ${MAX_MESSAGE_LENGTH} tekens.`,
    notWaiting: "Dit wacht niet meer op goedkeuring. Herlaad de pagina.",
  },
  en: {
    forbidden:
      "Only organisers submit something for approval, and only community managers send it back.",
    invalid:
      "This only works for one Repair Café or festival at a time, when saving a draft.",
    noMessage: `Enter feedback, of at most ${MAX_MESSAGE_LENGTH} characters.`,
    notWaiting: "This is no longer waiting for approval. Reload the page.",
  },
};

const refuse = (
  req: PayloadRequest,
  reason: keyof (typeof MESSAGES)["nl"],
  status: number,
): never => {
  const t = MESSAGES[req.i18n.language === "nl" ? "nl" : "en"];
  // Public, otherwise it's only "Something went wrong"
  throw new APIError(t[reason], status, undefined, true);
};

const REQUESTED = "approvalRequested";
const getRequested = (req: PayloadRequest) =>
  req.context[REQUESTED] as Requested;

/** Whether a draft is submitted now, so it has to be complete. */
export const isSubmitting = (req: PayloadRequest): boolean =>
  getRequested(req)?.action === "submit";

/** Checks who can do what's in the query, before anything is saved. */
const readRequest: CollectionBeforeOperationHook = ({
  args,
  operation,
  req,
}) => {
  if (!["create", "update", "restoreVersion"].includes(operation)) return;
  const { data, draft, id } = args as {
    data?: { _status?: unknown; approvalMessage?: unknown };
    draft?: boolean;
    id?: number | string;
  };
  const requested: Requested = {
    isDraft: draft === true,
    events: new Map(),
  };
  const action = req.query?.approval;

  if (action) {
    const isSubmit = action === "submit";
    if (!isSubmit && action !== "send-back") refuse(req, "invalid", 400);
    if (!(isSubmit ? isOrganiser(req.user) : isManager(req.user)))
      refuse(req, "forbidden", 403);
    if (
      !requested.isDraft ||
      data?._status === "published" ||
      operation === "restoreVersion" ||
      // A new one can be submitted right away
      (!id && !(isSubmit && operation === "create"))
    )
      refuse(req, "invalid", 400);
    requested.action = action as ApprovalAction;
    if (!isSubmit) {
      const text = data?.approvalMessage;
      const message = typeof text === "string" ? text.trim() : "";
      if (!message || message.length > MAX_MESSAGE_LENGTH)
        refuse(req, "noMessage", 400);
      requested.message = message;
    }
  }
  req.context[REQUESTED] = requested;
};

/** Sets the fields of cms/fields/approval.ts. Saving a draft without an action leaves them as they are. */
const updateApproval: CollectionBeforeChangeHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  const { action, events, isDraft, message } = getRequested(req);
  // Not the values of an older version that's restored, or of what's duplicated
  const previous = operation === "update" ? originalDoc : undefined;
  let approval: Approval | null = previous?.approval ?? null;
  let approvalMessage: string | null = previous?.approvalMessage ?? null;
  let event: ApprovalEvent["type"] | undefined;

  if (
    data._status === "published" &&
    !(req.context.isRestoringVersion && isDraft)
  ) {
    // Publishing an older version instead isn't an approval
    if (approval === "submitted" && !req.context.isRestoringVersion)
      event = "approved";
    approval = null;
    approvalMessage = null;
  } else if (action === "submit") {
    if (approval !== "submitted") event = "submitted";
    approval = "submitted";
  } else if (action === "send-back") {
    if (approval !== "submitted") refuse(req, "notWaiting", 409);
    event = "sent-back";
    approval = "sent-back";
    approvalMessage = message!;
  }

  if (event) {
    // What's not in the versions is what's on the website, and that's not changed yet
    const current =
      previous &&
      (await req.payload.db.findOne<{ id: number; _status?: string }>({
        collection: collection.slug,
        req,
        where: { id: { equals: previous.id } },
      }));
    events.set(previous?.id, {
      type: event,
      isNew: current?._status !== "published",
    });
  }
  return { ...data, approval, approvalMessage };
};

/** Someone who adds a Repair Café or festival organises it. */
const linkOrganiser: CollectionAfterChangeHook = async ({
  collection,
  doc,
  operation,
  req,
}) => {
  if (operation === "create" && req.user && isOrganiser(req.user))
    await addLinks(req, req.user.id as number, {
      cafes: [],
      festivals: [],
      [collection.slug]: [doc.id],
    });
  return doc;
};

const notify: CollectionAfterChangeHook = async ({
  collection,
  doc,
  operation,
  req,
}) => {
  const { events, message } = getRequested(req);
  const event = events.get(operation === "create" ? undefined : doc.id);
  if (!event) return doc;

  await sendApprovalEmails(
    req,
    collection.slug as CollectionWithPages,
    event,
    doc,
    message,
  );
  return doc;
};

/** Organisers submit their drafts, community managers publish them or send them back. */
export const approvalHooks = {
  beforeOperation: [readRequest],
  beforeChange: [updateApproval],
  afterChange: [linkOrganiser, notify],
};
