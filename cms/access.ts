import type { Access, FieldAccess, Where } from "payload";
import { getToday } from "./utils/today";

// Both the user on the server and the one in the admin's browser code fit this
type MaybeUser = { id: number | string; role?: unknown } | null | undefined;

export const isAdmin = (user: MaybeUser): boolean => user?.role === "admin";

export const admin: Access = ({ req: { user } }) => isAdmin(user);

// Admins and community managers. Not just everyone who's logged in, since
// organisers will get an account too (#97).
export const isManager = (user: MaybeUser): boolean =>
  isAdmin(user) || user?.role === "community-manager";

export const manager: Access = ({ req: { user } }) => isManager(user);

/** Used by an AI assistant, with an API key. Can only save drafts, see draftsOnlyForAssistant. */
export const isAssistant = (user: MaybeUser): boolean =>
  user?.role === "assistant";

// Everyone who can edit the Repair Cafés, festivals and pages
export const isEditor = (user: MaybeUser): boolean =>
  isManager(user) || isAssistant(user);

export const editor: Access = ({ req: { user } }) => isEditor(user);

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

export const managerField: FieldAccess = ({ req: { user } }) => isManager(user);

export const editorField: FieldAccess = ({ req: { user } }) => isEditor(user);

export const adminField: FieldAccess = ({ req: { user } }) => isAdmin(user);

// Admins can access every user, others only their own account.
// Once there are organisers (#97), community managers get access to those too.
export const adminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return { id: { equals: user.id } };
};

// An assistant can't change its own account, so not its password or API key either
export const adminOrSelfUnlessAssistant: Access = (args) =>
  !isAssistant(args.req.user) && adminOrSelf(args);
