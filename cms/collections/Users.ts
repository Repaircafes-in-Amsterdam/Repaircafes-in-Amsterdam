import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";
import { admin, adminField, adminOrSelf, isAdmin } from "../access";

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
  auth: true,
  access: {
    admin: ({ req: { user } }) => Boolean(user),
    create: admin,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: admin,
    unlock: admin,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "email", "role"],
    // Others reach their own account through the account menu
    hidden: ({ user }) => !isAdmin(user as Parameters<typeof isAdmin>[0]),
  },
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
      defaultValue: "community-manager",
      options: [
        { value: "admin", label: { nl: "Beheerder", en: "Admin" } },
        {
          value: "community-manager",
          label: { nl: "Communitymanager", en: "Community manager" },
        },
      ],
      // Otherwise people could give themselves more rights
      access: { create: adminField, update: adminField },
      saveToJWT: true,
    },
  ],
  hooks: { beforeChange: [makeFirstUserAdmin] },
};
