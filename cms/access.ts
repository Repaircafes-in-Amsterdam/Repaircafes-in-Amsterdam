import type { Access, FieldAccess } from "payload";

export type Role = "admin" | "community-manager";

// Both the user on the server and the one in the admin's browser code fit this
type MaybeUser = { id: number | string; role?: unknown } | null | undefined;

export const isAdmin = (user: MaybeUser): boolean => user?.role === "admin";

export const admin: Access = ({ req: { user } }) => isAdmin(user);

export const adminField: FieldAccess = ({ req: { user } }) => isAdmin(user);

// Admins can access every user, others only their own account.
// Once there are organisers (#97), community managers get access to those too.
export const adminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return { id: { equals: user.id } };
};
