import type { CollectionConfig } from "payload";
import { manager, managerOrPublished } from "../access";
import { addressFields } from "../fields/address";
import { slug } from "../fields/slug";
import { endTime, time, url } from "../fields/validators";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { validateDrafts } from "../hooks/validateDrafts";

const revalidate = revalidatePublishedHooks("festivals");

export const Festivals: CollectionConfig = {
  slug: "festivals",
  labels: {
    singular: { nl: "Festival", en: "Festival" },
    plural: { nl: "Festivals", en: "Festivals" },
  },
  access: {
    create: manager,
    read: managerOrPublished,
    readVersions: manager,
    update: manager,
    delete: manager,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "location", "district", "_status", "updatedAt"],
    pagination: { defaultLimit: 50 },
  },
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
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
      fields: [
        {
          name: "startTime",
          type: "text",
          label: { nl: "Begintijd", en: "Start time" },
          required: true,
          validate: time,
          admin: { placeholder: "10:00" },
        },
        {
          name: "endTime",
          type: "text",
          label: { nl: "Eindtijd", en: "End time" },
          required: true,
          validate: endTime,
          admin: { placeholder: "16:00" },
        },
      ],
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
    {
      name: "description",
      type: "textarea",
      label: { nl: "Beschrijving", en: "Description" },
      localized: true,
      required: true,
      admin: { rows: 10 },
    },
    {
      name: "link",
      type: "text",
      label: { nl: "Link naar meer info", en: "Link to more info" },
      validate: url,
      admin: { placeholder: "https://www.voorbeeld.nl/festival" },
    },
    slug,
  ],
};
