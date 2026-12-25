import type { Field } from "payload";
import { DISTRICTS } from "@/app/constants";
import { formatPostcode, postcode } from "./validators";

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
        name: "postcode",
        type: "text",
        label: { nl: "Postcode", en: "Postcode" },
        validate: postcode,
        hooks: { beforeChange: [({ value }) => formatPostcode(value)] },
        admin: { placeholder: "1012 AB" },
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
