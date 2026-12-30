import type { CollectionConfig } from "payload";
import {
  editorOrOrganiser,
  manager,
  onlyOwnForOrganisers,
  updateOwn,
  readFestivals,
} from "../access";
import { approvalComponents, approvalFields } from "../fields/approval";
import { addressFields } from "../fields/address";
import { localizedTextarea } from "../fields/localizedTextarea";
import { dayOnly } from "../fields/openingTimes";
import { organisers } from "../fields/organisers";
import { slug } from "../fields/slug";
import { timeFields } from "../fields/times";
import { translations } from "../fields/translations";
import { atLeastOne, url } from "../fields/validators";
import { webLink } from "../fields/webLink";
import { approvalHooks } from "../hooks/approval";
import { draftsOnly } from "../hooks/draftsOnly";
import { explainTakenName } from "../hooks/explainTakenName";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { validateDrafts } from "../hooks/validateDrafts";
import { previewIn } from "../preview";
import { changesEndpoint } from "../changesEndpoint";
import { revertEndpoint } from "../revertEndpoint";

const revalidate = revalidatePublishedHooks("festivals");

export const Festivals: CollectionConfig = {
  slug: "festivals",
  labels: {
    singular: { nl: "Festival", en: "Festival" },
    plural: { nl: "Festivals", en: "Festivals" },
  },
  access: {
    create: editorOrOrganiser,
    read: readFestivals,
    readVersions: manager,
    update: updateOwn("festivals"),
    delete: manager,
  },
  admin: {
    // It could put Dutch texts in the English version, and then nothing says a translation is missing
    disableCopyToLocale: true,
    ...previewIn("festivals"),
    useAsTitle: "name",
    components: approvalComponents("festivals"),
    defaultColumns: [
      "name",
      "location",
      "district",
      "_status",
      "approval",
      "organisers",
      "updatedAt",
    ],
    pagination: { defaultLimit: 50 },
    baseFilter: onlyOwnForOrganisers("festivals"),
  },
  endpoints: [changesEndpoint("festivals"), revertEndpoint("festivals")],
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
    beforeOperation: [draftsOnly, ...approvalHooks.beforeOperation],
    ...slugRedirectHooks,
    ...revalidate,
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
    ...approvalFields("festivals"),
    {
      name: "name",
      type: "text",
      label: { nl: "Naam", en: "Name" },
      required: true,
      admin: {
        description: {
          nl: "Bijvoorbeeld: Het Ruilfestival, Cinekid Speelgoed Repair Café. Is het onderdeel van een groter festival, gebruik dan die naam.",
          en: "For example: Het Ruilfestival, Cinekid Speelgoed Repair Café. If it's part of a larger festival, use that name.",
        },
      },
    },
    {
      name: "dates",
      type: "array",
      label: { nl: "Datums", en: "Dates" },
      labels: {
        singular: { nl: "Datum", en: "Date" },
        plural: { nl: "Datums", en: "Dates" },
      },
      required: true,
      minRows: 1,
      validate: atLeastOne(
        "Voeg minstens één datum toe",
        "Add at least one date",
      ),
      admin: {
        components: { RowLabel: "/cms/components/RowLabels#DateLabel" },
      },
      fields: [
        {
          // Stored as noon UTC, so the first 10 characters are always the day
          name: "date",
          type: "date",
          label: { nl: "Datum", en: "Date" },
          required: true,
          admin: dayOnly,
        },
      ],
    },
    {
      type: "row",
      fields: timeFields({ required: true }),
    },
    {
      name: "location",
      type: "text",
      label: { nl: "Locatie", en: "Location" },
      required: true,
      admin: {
        description: {
          nl: "Naam van de plek, bijvoorbeeld: De Hallen, Bioscoop Pathé Amsterdam-Noord",
          en: "Name of the venue, for example: De Hallen, Bioscoop Pathé Amsterdam-Noord",
        },
      },
    },
    ...addressFields,
    localizedTextarea({
      name: "description",
      label: { nl: "Beschrijving", en: "Description" },
      required: true,
      admin: { rows: 10 },
    }),
    webLink({
      name: "link",
      label: { nl: "Link naar meer info", en: "Link to more info" },
      validate: url,
      placeholder: "https://www.voorbeeld.nl/festival",
    }),
    translations("festivals"),
    organisers("festivals"),
    slug,
  ],
};
