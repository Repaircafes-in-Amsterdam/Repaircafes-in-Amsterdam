import type { CollectionConfig } from "payload";
import { admin, isAdmin } from "../access";
import { revalidateHooks } from "../hooks/revalidate";
import { collectionsWithPages } from "../pagePaths";

// Filled automatically when a slug changes, see slugRedirects. Payload has a plugin for this, but
// that's little more than these fields and isn't available in Dutch.
export const Redirects: CollectionConfig = {
  slug: "redirects",
  labels: {
    singular: { nl: "Doorverwijzing", en: "Redirect" },
    plural: { nl: "Doorverwijzingen", en: "Redirects" },
  },
  access: { create: admin, read: admin, update: admin, delete: admin },
  admin: {
    useAsTitle: "from",
    defaultColumns: ["from", "to", "createdAt"],
    description: {
      nl: "Worden vanzelf toegevoegd als de slug van iets op de website verandert.",
      en: "Added automatically when the slug of something on the website changes.",
    },
    hidden: ({ user }) => !isAdmin(user as Parameters<typeof isAdmin>[0]),
  },
  hooks: revalidateHooks("redirects"),
  fields: [
    {
      name: "from",
      type: "text",
      label: { nl: "Oude pagina", en: "Old page" },
      required: true,
      unique: true,
      index: true,
      admin: {
        placeholder: "/cafe/oude-naam",
        description: {
          nl: "Zonder taal, dus niet /en/cafe/oude-naam",
          en: "Without a language, so not /en/cafe/oude-naam",
        },
      },
    },
    {
      name: "to",
      type: "relationship",
      label: { nl: "Verwijst naar", en: "Redirects to" },
      relationTo: collectionsWithPages,
      required: true,
    },
  ],
};
