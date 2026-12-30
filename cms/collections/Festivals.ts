import type { CollectionConfig } from "payload";
import {
  editor,
  manager,
  onlyOwnForOrganisers,
  readFestivals,
} from "../access";
import { addressFields } from "../fields/address";
import { localizedTextarea } from "../fields/localizedTextarea";
import { organisers } from "../fields/organisers";
import { slug } from "../fields/slug";
import { timeFields } from "../fields/times";
import { translations } from "../fields/translations";
import { url } from "../fields/validators";
import { draftsOnlyForAssistant } from "../hooks/draftsOnlyForAssistant";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { validateDrafts } from "../hooks/validateDrafts";
import { previewIn } from "../preview";

const revalidate = revalidatePublishedHooks("festivals");

export const Festivals: CollectionConfig = {
  slug: "festivals",
  labels: {
    singular: { nl: "Festival", en: "Festival" },
    plural: { nl: "Festivals", en: "Festivals" },
  },
  access: {
    create: editor,
    read: readFestivals,
    readVersions: manager,
    update: editor,
    delete: manager,
  },
  admin: {
    ...previewIn("festivals"),
    useAsTitle: "name",
    defaultColumns: [
      "name",
      "location",
      "district",
      "_status",
      "organisers",
      "updatedAt",
    ],
    pagination: { defaultLimit: 50 },
    baseFilter: onlyOwnForOrganisers("festivals"),
  },
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
    beforeOperation: [draftsOnlyForAssistant],
    ...slugRedirectHooks,
    ...revalidate,
    beforeValidate: [validateDrafts],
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
          admin: {
            date: { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" },
          },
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
    {
      name: "link",
      type: "text",
      label: { nl: "Link naar meer info", en: "Link to more info" },
      validate: url,
      admin: { placeholder: "https://www.voorbeeld.nl/festival" },
    },
    translations,
    organisers("festivals"),
    slug,
  ],
};
