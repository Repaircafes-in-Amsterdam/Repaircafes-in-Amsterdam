import type {
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldAccess,
} from "payload";
import {
  admin,
  adminField,
  isAdmin,
  isAssistant,
  isManager,
  readUsers,
  updateUsers,
} from "../access";
import { organisesFields } from "../fields/organisers";
import { userStatusFields } from "../fields/userStatus";
import { acceptInvitation, inviteEndpoint } from "../invite";
import { checkPassword, checkResetPassword } from "../password";
import type { User } from "../payload-types";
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

// A key works until it's revoked, so there are none with more rights than an assistant has
// Payload also uses this for whether the form shows there is one, and then the user is in data.
const apiKeyAccess: FieldAccess<User> = ({ data, doc, req: { user } }) =>
  isAdmin(user) && isAssistant((doc ?? data) as User | undefined);

// Otherwise the key would get more rights when an assistant gets another role
const onlyAssistantsHaveKeys: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) =>
  (data.role ?? originalDoc?.role) === "assistant"
    ? data
    : { ...data, enableAPIKey: false, apiKey: null, apiKeyIndex: null };

export const Users: CollectionConfig = {
  slug: "users",
  labels: {
    singular: { nl: "Gebruiker", en: "User" },
    plural: { nl: "Gebruikers", en: "Users" },
  },
  auth: {
    // A month, instead of 2 hours. Using the admin extends it.
    tokenExpiration: 30 * 24 * 60 * 60,
    // Only for assistants, see apiKeyAccess
    useAPIKey: true,
  },
  access: {
    // The assistant only uses the API
    admin: ({ req: { user } }) => Boolean(user) && !isAssistant(user),
    // People are invited instead of making up a password for them, see inviteEndpoint. That one, the
    // "create first user" screen and create-admin don't go through these checks.
    create: () => false,
    read: readUsers,
    update: updateUsers,
    delete: admin,
    unlock: admin,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "email", "role", "cafes", "festivals", "status"],
    components: { Description: "/cms/components/InviteUser" },
    // Others reach their own account through the account menu
    hidden: ({ user }) => !isManager(user as Parameters<typeof isManager>[0]),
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
      name: "phone",
      type: "text",
      label: { nl: "Telefoonnummer", en: "Phone number" },
      admin: {
        autoComplete: "tel",
        description: {
          nl: "Alleen zichtbaar voor beheerders, communitymanagers en mede-organisatoren.",
          en: "Only visible to admins, community managers and fellow organisers.",
        },
      },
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
    ...organisesFields,
    {
      // Added by useAPIKey, this only changes who can set it
      name: "apiKey",
      type: "text",
      label: { nl: "API-sleutel", en: "API key" },
      access: { create: () => false, update: apiKeyAccess },
    },
    // Also added by it, for its own part of the form. Without this the form gets extra checkboxes, and
    // saving with "enableAPIKey" off revokes the key.
    {
      name: "enableAPIKey",
      type: "checkbox",
      admin: { hidden: true },
    },
    {
      name: "hasAPIKey",
      type: "checkbox",
      virtual: true,
      admin: { hidden: true },
    },
    ...userStatusFields,
  ],
  hooks: {
    beforeOperation: [checkResetPassword],
    beforeValidate: [checkPassword],
    beforeChange: [makeFirstUserAdmin, onlyAssistantsHaveKeys],
    afterLogin: [acceptInvitation],
  },
};
