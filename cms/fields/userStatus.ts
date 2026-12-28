import type { Field, SelectField } from "payload";
import { adminField } from "../access";

/**
 * Calculated, so nothing has to keep track of invitations that expire. Users only have an invitedUntil
 * from when they're invited until they log in for the first time.
 */
export function getUserStatus(
  invitedUntil: Date | string | null | undefined,
  now = new Date(),
) {
  if (!invitedUntil) return "active";
  return new Date(invitedUntil) > now ? "invited" : "expired";
}

const status: SelectField = {
  name: "status",
  type: "select",
  virtual: true,
  label: { nl: "Status", en: "Status" },
  options: [
    { value: "active", label: { nl: "Actief", en: "Active" } },
    { value: "invited", label: { nl: "Uitgenodigd", en: "Invited" } },
    {
      value: "expired",
      label: { nl: "Uitnodiging verlopen", en: "Invitation expired" },
    },
  ],
  access: { read: adminField },
  admin: {
    position: "sidebar",
    readOnly: true,
    disableListFilter: true,
    description: {
      nl: "Wordt actief bij de eerste keer inloggen. Is de uitnodiging verlopen, nodig diegene dan opnieuw uit.",
      en: "Becomes active on the first login. When the invitation has expired, invite them again.",
    },
  },
  hooks: {
    afterRead: [({ data }) => getUserStatus(data?.invitedUntil)],
  },
};

export const userStatusFields: Field[] = [
  status,
  {
    name: "invitedUntil",
    type: "date",
    // Only set by the invitations and logins, which don't go through these checks
    access: { create: () => false, read: adminField, update: () => false },
    admin: { hidden: true, disableListColumn: true, disableListFilter: true },
  },
];
