import type { CollectionConfig, Field } from "payload";
import {
  editorOrOrganiser,
  editorField,
  isEditor,
  manager,
  managerField,
  notForOrganisers,
  onlyOwnForOrganisers,
  updateOwn,
  readCafes,
} from "../access";
import { approvalComponents, approvalFields } from "../fields/approval";
import { addressFields } from "../fields/address";
import { button } from "../fields/button";
import { coordinateFields } from "../fields/coordinates";
import { localizedTextarea } from "../fields/localizedTextarea";
import { activePeriodFields, openingTimesFields } from "../fields/openingTimes";
import { organisers } from "../fields/organisers";
import { slug } from "../fields/slug";
import { facebook, instagram, orgPage, url } from "../fields/validators";
import { translations } from "../fields/translations";
import { webLink } from "../fields/webLink";
import { websiteStatus } from "../fields/websiteStatus";
import { removeDonation } from "../hooks/donations";
import { approvalHooks } from "../hooks/approval";
import { draftsOnly } from "../hooks/draftsOnly";
import { explainTakenName } from "../hooks/explainTakenName";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { validateDrafts } from "../hooks/validateDrafts";
import { lookupEndpoints } from "../lookup/endpoints";
import { openingTimesEndpoints } from "../openingTimesEndpoints";
import { previewIn } from "../preview";
import { changesEndpoint } from "../changesEndpoint";
import { revertEndpoint } from "../revertEndpoint";

const revalidate = revalidatePublishedHooks("cafes");

const publicFields: Field[] = [
  // First, since it can fill in most of the others
  webLink({
    name: "orgPage",
    label: { nl: "Pagina op repaircafe.org", en: "Repaircafe.org page" },
    validate: orgPage,
    placeholder: "https://www.repaircafe.org/cafe/repair-cafe-diemen",
  }),
  button("OrgPageLookup"),
  {
    type: "row",
    fields: [
      {
        name: "email",
        type: "email",
        label: { nl: "Publiek e-mailadres", en: "Public email address" },
        admin: {
          placeholder: "repaircafe@voorbeeld.nl",
          components: { Field: "/cms/components/PublicEmailInput" },
        },
      },
      webLink({
        name: "website",
        label: "Website",
        validate: url,
        placeholder: "https://repaircafejeltje.nl",
      }),
    ],
  },
  {
    type: "row",
    fields: [
      webLink({
        name: "instagram",
        label: "Instagram",
        validate: instagram,
        placeholder: "https://www.instagram.com/voorbeeld",
      }),
      webLink({
        name: "facebook",
        label: "Facebook",
        validate: facebook,
        placeholder: "https://www.facebook.com/voorbeeld",
      }),
    ],
  },
  localizedTextarea({
    name: "doRepair",
    label: { nl: "Wat repareren jullie?", en: "What do you repair?" },
    admin: {
      description: {
        nl: "Bijvoorbeeld: Elektronica, kleding, fietsen, meubels, messen (slijpen)",
        en: "For example: Electronics, clothing, bicycles, furniture, knives (sharpening)",
      },
    },
  }),
  localizedTextarea({
    name: "dontRepair",
    label: {
      nl: "Wat repareren jullie niet?",
      en: "What don't you repair?",
    },
    admin: {
      description: {
        nl: "Bijvoorbeeld: Telefoons, Nespresso, tv's, grote apparaten zoals ovens",
        en: "For example: Phones, Nespresso, TVs, large appliances like ovens",
      },
    },
  }),
  localizedTextarea({
    name: "moreInfo",
    label: { nl: "Meer informatie", en: "More information" },
    admin: {
      description: {
        nl: "Andere dingen die bezoekers moeten weten",
        en: "Other things visitors should know",
      },
    },
  }),
];

const internalFields: Field[] = [
  {
    // One group, so a single rule keeps all of these from visitors
    name: "internal",
    type: "group",
    label: false,
    access: {
      create: editorField,
      read: editorField,
      update: editorField,
    },
    admin: {
      description: {
        nl: "Niet zichtbaar voor bezoekers van de website.",
        en: "Not visible to visitors of the website.",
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
        // Not for the assistant, what that reads goes to an AI company
        access: {
          create: managerField,
          read: managerField,
          update: managerField,
        },
        admin: {
          description: {
            nl: "Namen, e-mailadressen en telefoonnummers van de organisatoren. Niet zichtbaar voor een assistent (AI), de andere velden hierboven wel.",
            en: "Names, email addresses and phone numbers of the organisers. Not visible to an assistant (AI), the other fields above are.",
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
    create: editorOrOrganiser,
    read: readCafes,
    // Also holds old versions of the contact persons
    readVersions: manager,
    update: updateOwn("cafes"),
    delete: manager,
  },
  admin: {
    // It could put Dutch texts in the English version, and then nothing says a translation is missing
    disableCopyToLocale: true,
    ...previewIn("cafes"),
    useAsTitle: "name",
    components: approvalComponents("cafes"),
    defaultColumns: [
      "name",
      "district",
      "websiteStatus",
      "approval",
      "organisers",
      "updatedAt",
    ],
    pagination: { defaultLimit: 100 },
    baseFilter: onlyOwnForOrganisers("cafes"),
  },
  defaultSort: "name",
  endpoints: [
    ...lookupEndpoints,
    ...openingTimesEndpoints,
    changesEndpoint("cafes"),
    revertEndpoint("cafes"),
  ],
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
    beforeOperation: [draftsOnly, ...approvalHooks.beforeOperation],
    ...slugRedirectHooks,
    ...revalidate,
    beforeDelete: [...slugRedirectHooks.beforeDelete, removeDonation],
    beforeValidate: [validateDrafts],
    afterError: [explainTakenName],
    beforeChange: [
      ...approvalHooks.beforeChange,
      ...slugRedirectHooks.beforeChange,
      ...revalidate.beforeChange,
    ],
    afterChange: [
      ...slugRedirectHooks.afterChange,
      ...revalidate.afterChange,
      ...approvalHooks.afterChange,
    ],
  },
  fields: [
    ...approvalFields("cafes"),
    {
      name: "name",
      type: "text",
      label: { nl: "Naam", en: "Name" },
      required: true,
      admin: {
        description: {
          nl: 'Zonder "Repair Café" of "Amsterdam", bijvoorbeeld: Jeltje, Oud-Noord, De Meevaart',
          en: 'Without "Repair Café" or "Amsterdam", for example: Jeltje, Oud-Noord, De Meevaart',
        },
      },
    },
    {
      type: "tabs",
      tabs: [
        { label: { nl: "Gegevens", en: "Details" }, fields: publicFields },
        {
          label: { nl: "Locatie", en: "Location" },
          fields: [...addressFields, ...coordinateFields],
        },
        {
          label: { nl: "Openingstijden", en: "Opening times" },
          fields: openingTimesFields,
        },
        {
          label: { nl: "Donaties", en: "Donations" },
          fields: [button("DonationLink")],
        },
        {
          label: { nl: "Intern", en: "Internal" },
          // Only hides the tab, the access of the field is what keeps it private
          admin: { condition: (_, __, { user }) => isEditor(user) },
          fields: internalFields,
        },
      ],
    },
    translations("cafes"),
    websiteStatus,
    organisers("cafes"),
    slug,
    {
      name: "verified",
      type: "checkbox",
      label: { nl: "Bevestigd", en: "Confirmed" },
      defaultValue: false,
      // For organisers a community manager confirms it, when approving
      access: { create: editorField, update: editorField },
      admin: {
        position: "sidebar",
        condition: notForOrganisers,
        description: {
          nl: "Zonder vinkje staat op de website dat de informatie nog niet bevestigd is.",
          en: "When unchecked, the website says the information isn't confirmed yet.",
        },
      },
    },
    ...activePeriodFields,
  ],
};
