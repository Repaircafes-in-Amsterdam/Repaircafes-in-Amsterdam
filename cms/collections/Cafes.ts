import type { CollectionConfig, Field } from "payload";
import { manager, managerField, managerOrOnWebsite } from "../access";
import { addressFields } from "../fields/address";
import { button } from "../fields/button";
import { coordinateFields } from "../fields/coordinates";
import { activePeriodFields, openingTimesFields } from "../fields/openingTimes";
import { slug } from "../fields/slug";
import { url } from "../fields/validators";
import { websiteStatus } from "../fields/websiteStatus";
import { checkDraftRules } from "../hooks/checkDraftRules";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { lookupEndpoints } from "../lookup/endpoints";
import { openingTimesEndpoints } from "../openingTimesEndpoints";

const revalidate = revalidatePublishedHooks("cafes");

const publicFields: Field[] = [
  // First, since it can fill in most of the others
  {
    name: "orgPage",
    type: "text",
    label: { nl: "Pagina op repaircafe.org", en: "Repaircafe.org page" },
    validate: url,
    admin: {
      placeholder: "https://www.repaircafe.org/cafe/repair-cafe-diemen",
    },
  },
  button("OrgPageLookup"),
  ...addressFields,
  ...coordinateFields,
  {
    type: "row",
    fields: [
      {
        name: "email",
        type: "email",
        label: { nl: "Publiek e-mailadres", en: "Public email address" },
      },
      {
        name: "website",
        type: "text",
        label: "Website",
        validate: url,
        admin: { placeholder: "https://www.voorbeeld.nl" },
      },
    ],
  },
  {
    type: "row",
    fields: [
      {
        name: "instagram",
        type: "text",
        label: "Instagram",
        validate: url,
        admin: { placeholder: "https://www.instagram.com/voorbeeld" },
      },
      {
        name: "facebook",
        type: "text",
        label: "Facebook",
        validate: url,
        admin: { placeholder: "https://www.facebook.com/voorbeeld" },
      },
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
    read: managerOrOnWebsite,
    // Also holds old versions of the internal fields
    readVersions: manager,
    update: manager,
    delete: manager,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: [
      "name",
      "district",
      "websiteStatus",
      "verified",
      "updatedAt",
    ],
    pagination: { defaultLimit: 100 },
  },
  defaultSort: "name",
  endpoints: [...lookupEndpoints, ...openingTimesEndpoints],
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
    ...slugRedirectHooks,
    ...revalidate,
    beforeValidate: [checkDraftRules],
    beforeChange: [
      ...slugRedirectHooks.beforeChange,
      ...revalidate.beforeChange,
    ],
    afterChange: [...slugRedirectHooks.afterChange, ...revalidate.afterChange],
  },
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
        {
          label: { nl: "Openingstijden", en: "Opening times" },
          fields: openingTimesFields,
        },
        { label: { nl: "Intern", en: "Internal" }, fields: internalFields },
      ],
    },
    websiteStatus,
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
    ...activePeriodFields,
  ],
};
