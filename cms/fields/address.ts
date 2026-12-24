import type { Field } from "payload";

const DISTRICTS = [
  "Centrum",
  "Diemen",
  "Nieuw-West",
  "Noord",
  "Oost",
  "Weesp",
  "West",
  "Zuid",
  "Zuidoost",
];

export const addressFields: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "address",
        type: "text",
        label: { nl: "Adres", en: "Address" },
        required: true,
        admin: {
          description: {
            nl: "Straat en huisnummer",
            en: "Street and house number",
          },
        },
      },
      {
        name: "city",
        type: "text",
        label: { nl: "Plaats", en: "City" },
        required: true,
        defaultValue: "Amsterdam",
      },
    ],
  },
  {
    name: "district",
    type: "select",
    label: { nl: "Stadsdeel", en: "District" },
    required: true,
    options: DISTRICTS,
  },
];
