import type { CollectionConfig, Field } from "payload";
import { manager, managerField, managerOrPublished } from "../access";
import { addressFields } from "../fields/address";
import { coordinateFields } from "../fields/coordinates";
import { slug } from "../fields/slug";
import { url } from "../fields/validators";

const publicFields: Field[] = [
  ...addressFields,
  ...coordinateFields,
  {
    name: "email",
    type: "email",
    label: { nl: "Publiek e-mailadres", en: "Public email address" },
  },
  {
    type: "row",
    fields: [
      { name: "website", type: "text", label: "Website", validate: url },
      {
        name: "orgPage",
        type: "text",
        label: { nl: "Pagina op repaircafe.org", en: "Repaircafe.org page" },
        validate: url,
      },
    ],
  },
  {
    type: "row",
    fields: [
      { name: "instagram", type: "text", label: "Instagram", validate: url },
      { name: "facebook", type: "text", label: "Facebook", validate: url },
    ],
  },
  {
    name: "doRepair",
    type: "textarea",
    label: { nl: "Wat repareren jullie?", en: "What do you repair?" },
    localized: true,
  },
  {
    name: "dontRepair",
    type: "textarea",
    label: {
      nl: "Wat repareren jullie niet?",
      en: "What don't you repair?",
    },
    localized: true,
  },
  {
    name: "moreInfo",
    type: "textarea",
    label: { nl: "Meer informatie", en: "More information" },
    localized: true,
  },
];

const internalFields: Field[] = [
  {
    // One group, so a single rule keeps all of these from visitors
    name: "internal",
    type: "group",
    label: false,
    access: {
      create: managerField,
      read: managerField,
      update: managerField,
    },
    admin: {
      description: {
        nl: "Alleen zichtbaar voor beheerders en communitymanagers.",
        en: "Only visible to admins and community managers.",
      },
    },
    fields: [
      {
        name: "requests",
        type: "textarea",
        label: { nl: "Hulpvragen", en: "Requests" },
        admin: {
          description: {
            nl: "Vragen van de organisatoren die we moeten onthouden",
            en: "Requests from the organisers we need to remember",
          },
        },
      },
      {
        name: "notes",
        type: "textarea",
        label: { nl: "Notities", en: "Notes" },
        admin: {
          description: {
            nl: "Algemene notities en eerder contact",
            en: "General notes and previous contact",
          },
          rows: 8,
        },
      },
      {
        name: "contact",
        type: "textarea",
        label: { nl: "Contactpersonen", en: "Contact persons" },
        admin: {
          description: {
            nl: "Namen, e-mailadressen en telefoonnummers van de organisatoren",
            en: "Names, email addresses and phone numbers of the organisers",
          },
          rows: 6,
        },
      },
    ],
  },
];

export const Cafes: CollectionConfig = {
  slug: "cafes",
  labels: {
    singular: { nl: "Repair Café", en: "Repair Café" },
    plural: { nl: "Repair Cafés", en: "Repair Cafés" },
  },
  access: {
    create: manager,
    read: managerOrPublished,
    // Also holds old versions of the internal fields
    readVersions: manager,
    update: manager,
    delete: manager,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "district", "_status", "verified", "updatedAt"],
    pagination: { defaultLimit: 100 },
  },
  defaultSort: "name",
  versions: { drafts: true, maxPerDoc: 50 },
  fields: [
    {
      name: "name",
      type: "text",
      label: { nl: "Naam", en: "Name" },
      required: true,
    },
    {
      type: "tabs",
      tabs: [
        { label: { nl: "Gegevens", en: "Details" }, fields: publicFields },
        { label: { nl: "Intern", en: "Internal" }, fields: internalFields },
      ],
    },
    slug,
    {
      name: "verified",
      type: "checkbox",
      label: { nl: "Bevestigd", en: "Confirmed" },
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: {
          nl: "Zonder vinkje staat op de website dat de informatie nog niet bevestigd is.",
          en: "When unchecked, the website says the information isn't confirmed yet.",
        },
      },
    },
  ],
};
