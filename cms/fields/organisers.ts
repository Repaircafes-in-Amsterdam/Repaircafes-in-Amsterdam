import type { Field, FieldHook, JoinField } from "payload";
import {
  isAssistant,
  managerField,
  managerOrOrganiserField,
  managerOrSelfField,
} from "../access";
import type { OrganisedCollection } from "../pagePaths";

const organises = (
  name: OrganisedCollection,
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

/**
 * Payload lists someone again for every festival they organise, since readUsers looks at those too.
 * Works because all organisers are loaded at once, a limit would count the double ones.
 */
const withoutDoubles: FieldHook = ({ value }) => {
  if (!Array.isArray(value?.docs)) return value;
  // Still objects with an id, or ids
  const docs = new Map(
    value.docs.map((one: number | { id: number }) => [
      typeof one === "object" ? one.id : one,
      one,
    ]),
  );
  return { ...value, docs: [...docs.values()] };
};

/** The other way around, for the page and the list of a Repair Café or festival. Not stored. */
export const organisers = (on: OrganisedCollection): JoinField => ({
  name: "organisers",
  type: "join",
  collection: "users",
  on,
  label: { nl: "Organisatoren", en: "Organisers" },
  // All of them
  defaultLimit: 0,
  defaultSort: "name",
  access: { read: managerOrOrganiserField },
  hooks: { afterRead: [withoutDoubles] },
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
