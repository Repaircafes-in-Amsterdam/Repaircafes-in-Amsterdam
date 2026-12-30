import type { Field, JoinField } from "payload";
import {
  isAssistant,
  managerField,
  managerOrOrganiserField,
  managerOrSelfField,
} from "../access";
import type { CollectionWithPages } from "../pagePaths";

const organises = (
  name: CollectionWithPages,
  label: { nl: string; en: string },
): Field => ({
  name,
  type: "relationship",
  relationTo: name,
  hasMany: true,
  label,
  // Also the hidden ones, those can have organisers too
  access: {
    create: managerField,
    read: managerOrSelfField,
    update: managerField,
  },
  admin: {
    allowCreate: false,
    description: {
      nl: "Wat deze gebruiker organiseert",
      en: "What this user organises",
    },
    condition: (data) =>
      !isAssistant(data as Parameters<typeof isAssistant>[0]),
  },
});

/**
 * What someone organises. On their account and not on the Repair Café or festival, since those have
 * drafts and versions: restoring an old one could bring back a former organiser.
 */
export const organisesFields: Field[] = [
  organises("cafes", {
    nl: "Repair Cafés",
    en: "Repair Cafés",
  }),
  organises("festivals", {
    nl: "Festivals",
    en: "Festivals",
  }),
];

/** The other way around, for the page and the list of a Repair Café or festival. Not stored. */
export const organisers = (on: CollectionWithPages): JoinField => ({
  name: "organisers",
  type: "join",
  collection: "users",
  on,
  label: { nl: "Organisatoren", en: "Organisers" },
  // All of them
  defaultLimit: 0,
  defaultSort: "name",
  access: { read: managerOrOrganiserField },
  admin: {
    position: "sidebar",
    allowCreate: false,
    disableListFilter: true,
    components: {
      Cell: "/cms/components/OrganisersCell",
      Field: "/cms/components/Organisers",
    },
  },
});
