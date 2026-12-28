import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";
import { admin, adminField, adminOrSelf, isAdmin } from "../access";
import { userStatusFields } from "../fields/userStatus";
import { acceptInvitation, inviteEndpoint } from "../invite";
import { DEFAULT_ROLE, roles } from "../roles";

// The first user is created on the "create first user" screen of the admin.
// Without an admin nobody could manage the other users. Hooks run after the
// access checks, so those don't remove this role.
const makeFirstUserAdmin: CollectionBeforeChangeHook = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== "create") return data;
  const { totalDocs } = await req.payload.count({
    collection: "users",
    overrideAccess: true,
    req,
  });
  return totalDocs === 0 ? { ...data, role: "admin" } : data;
};

export const Users: CollectionConfig = {
  slug: "users",
  labels: {
    singular: { nl: "Gebruiker", en: "User" },
    plural: { nl: "Gebruikers", en: "Users" },
  },
  auth: {
    // A month, instead of 2 hours. Using the admin extends it.
    tokenExpiration: 30 * 24 * 60 * 60,
  },
  access: {
    admin: ({ req: { user } }) => Boolean(user),
    // Admins invite people instead of making up a password for them, see inviteEndpoint. That one, the
    // "create first user" screen and create-admin don't go through these checks.
    create: () => false,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: admin,
    unlock: admin,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "email", "role", "status"],
    components: { Description: "/cms/components/InviteUser" },
    // Others reach their own account through the account menu
    hidden: ({ user }) => !isAdmin(user as Parameters<typeof isAdmin>[0]),
  },
  endpoints: [inviteEndpoint],
  // The status is calculated from it
  forceSelect: { invitedUntil: true },
  fields: [
    {
      name: "name",
      type: "text",
      label: { nl: "Naam", en: "Name" },
      required: true,
    },
    {
      name: "role",
      type: "select",
      label: { nl: "Rol", en: "Role" },
      required: true,
      defaultValue: DEFAULT_ROLE,
      options: [...roles],
      // Otherwise people could give themselves more rights
      access: { create: adminField, update: adminField },
      saveToJWT: true,
    },
    ...userStatusFields,
  ],
  hooks: {
    beforeChange: [makeFirstUserAdmin],
    afterLogin: [acceptInvitation],
  },
};
