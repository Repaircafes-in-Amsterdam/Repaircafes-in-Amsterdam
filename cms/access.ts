import type {
  Access,
  Condition,
  FieldAccess,
  PayloadRequest,
  Where,
} from "payload";
import type { OrganisedCollection } from "./pagePaths";
import { getToday } from "./utils/today";

// Both the user on the server and the one in the admin's browser code fit this
type MaybeUser =
  | {
      id: number | string;
      role?: unknown;
      cafes?: unknown;
      festivals?: unknown;
    }
  | null
  | undefined;

export const isAdmin = (user: MaybeUser): boolean => user?.role === "admin";

export const admin: Access = ({ req: { user } }) => isAdmin(user);

// Admins and community managers. Not just everyone who's logged in, since
// organisers have an account too.
export const isManager = (user: MaybeUser): boolean =>
  isAdmin(user) || user?.role === "community-manager";

export const manager: Access = ({ req: { user } }) => isManager(user);

/** Used by an AI assistant, with an API key. Can only save drafts, see draftsOnly. */
export const isAssistant = (user: MaybeUser): boolean =>
  user?.role === "assistant";

export const isOrganiser = (user: MaybeUser): boolean =>
  user?.role === "organiser";

/** Condition for a field that organisers can't change or don't need. Only hides it, isn't what protects it. */
export const notForOrganisers: Condition = (_, __, { user }) =>
  !isOrganiser(user);

/** The ids of the Repair Cafés or festivals someone organises. */
export function getOwnIds(
  user: MaybeUser,
  collection: OrganisedCollection,
): number[] {
  const own = user?.[collection];
  if (!Array.isArray(own)) return [];
  // Depending on the depth these are ids or whole documents
  return own.map((item) => (typeof item === "object" ? item.id : item));
}

/** In the admin organisers only see their own, not everything that's on the website. */
export const onlyOwnForOrganisers =
  (collection: OrganisedCollection) =>
  ({ req: { user } }: { req: PayloadRequest }): Where | null =>
    isOrganiser(user) ? { id: { in: getOwnIds(user, collection) } } : null;

/** Adds the drafts of their own Repair Cafés or festivals to what visitors can see. */
const orOwn =
  (collection: OrganisedCollection, access: Access): Access =>
  async (args) => {
    const result = await access(args);
    const { user } = args.req;
    if (typeof result === "boolean" || !isOrganiser(user)) return result;
    const ids = getOwnIds(user, collection);
    return ids.length ? { or: [{ id: { in: ids } }, result] } : result;
  };

// Everyone who can edit the Repair Cafés, festivals and pages
export const isEditor = (user: MaybeUser): boolean =>
  isManager(user) || isAssistant(user);

export const editor: Access = ({ req: { user } }) => isEditor(user);

/** Everyone who uses the form of a Repair Café or festival, organisers only for their own. */
export const isEditorOrOrganiser = (user: MaybeUser): boolean =>
  isEditor(user) || isOrganiser(user);

export const editorOrOrganiser: Access = ({ req: { user } }) =>
  isEditorOrOrganiser(user);

/**
 * Organisers can change their own, but not publish them: that's after approval, see
 * cms/hooks/approval.ts. The admin uses this for which buttons it shows, draftsOnly refuses the rest.
 */
export const updateOwn =
  (collection: OrganisedCollection): Access =>
  ({ data, req: { user } }) => {
    if (!isOrganiser(user)) return isEditor(user);
    const ids = getOwnIds(user, collection);
    return (
      data?._status !== "published" && ids.length > 0 && { id: { in: ids } }
    );
  };

// Visitors, and the public API, only get what's published
export const editorOrPublished: Access = ({ req: { user } }) =>
  isEditor(user) || { _status: { equals: "published" } };

// Lets our own code also get the published ones outside their start and end date. Requests from
// outside can't set this.
export const ANY_DATE = { anyDate: true };

// Like editorOrPublished, but also only between the start and end date
export const editorOrOnWebsite: Access = ({ req }) => {
  if (isEditor(req.user)) return true;
  if (req.context?.anyDate) return editorOrPublished({ req });
  const today = getToday().toString();
  const isOnWebsite: Where = {
    and: [
      { _status: { equals: "published" } },
      {
        or: [
          { startDate: { exists: false } },
          { startDate: { less_than_equal: `${today}T23:59:59.999Z` } },
        ],
      },
      {
        or: [
          { endDate: { exists: false } },
          { endDate: { greater_than_equal: `${today}T00:00:00.000Z` } },
        ],
      },
    ],
  };
  return isOnWebsite;
};

export const readCafes = orOwn("cafes", editorOrOnWebsite);
export const readFestivals = orOwn("festivals", editorOrPublished);

export const managerField: FieldAccess = ({ req: { user } }) => isManager(user);

export const editorField: FieldAccess = ({ req: { user } }) => isEditor(user);

// Without an id it's about the field itself, like for the columns of a list
const isOwn = (
  user: MaybeUser,
  collection: OrganisedCollection,
  id?: number | string,
): boolean =>
  isOrganiser(user) &&
  (id === undefined || getOwnIds(user, collection).includes(Number(id)));

/** Also for organisers, but only of their own Repair Cafés or festivals. */
export const editorOrOwnField =
  (collection: OrganisedCollection): FieldAccess =>
  ({ id, req: { user } }) =>
    isEditor(user) || isOwn(user, collection, id);

/** The same, but not for an assistant. */
export const managerOrOwnField =
  (collection: OrganisedCollection): FieldAccess =>
  ({ id, req: { user } }) =>
    isManager(user) || isOwn(user, collection, id);

export const adminField: FieldAccess = ({ req: { user } }) => isAdmin(user);

// Who organises a Repair Café or festival, so not for visitors or an assistant
export const managerOrOrganiserField: FieldAccess = ({ req: { user } }) =>
  isManager(user) || isOrganiser(user);

// Someone's own account, and for managers all of them. Fellow organisers don't see what else someone
// organises. By id, since a form doesn't pass the document.
export const managerOrSelfField: FieldAccess = ({ id, req: { user } }) =>
  isManager(user) || (!!user && id === user.id);

/**
 * Admins can see every user. Community managers see everyone who organises something, and organisers
 * see the people they organise something with. Everyone sees their own account.
 */
export const readUsers: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (isAdmin(user)) return true;
  const self: Where = { id: { equals: user.id } };
  if (isManager(user))
    return {
      or: [
        self,
        { role: { equals: "organiser" } },
        { cafes: { exists: true } },
        { festivals: { exists: true } },
      ],
    };
  if (!isOrganiser(user)) return self;
  const fellows = (["cafes", "festivals"] as const).flatMap(
    (collection): Where[] => {
      const ids = getOwnIds(user, collection);
      return ids.length ? [{ [collection]: { in: ids } }] : [];
    },
  );
  return { or: [self, ...fellows] };
};

/**
 * Admins can change every user, community managers only organisers, and everyone their own account.
 * Except an assistant, so it can't change its password or API key either.
 */
export const updateUsers: Access = ({ req: { user } }) => {
  if (!user || isAssistant(user)) return false;
  if (isAdmin(user)) return true;
  const self: Where = { id: { equals: user.id } };
  return isManager(user)
    ? { or: [self, { role: { equals: "organiser" } }] }
    : self;
};
