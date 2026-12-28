import type { Field } from "payload";
import { DISTRICTS } from "@/app/constants";
import { button } from "./button";
import { formatPostcode } from "../utils/formatInput";
import { postcode } from "./validators";

// What's above the button is used to look up what's below it. For cafés the coordinates come next.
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
            nl: "Straat en huisnummer, bijvoorbeeld: Kamperfoelieweg 207",
            en: "Street and house number, for example: Kamperfoelieweg 207",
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
  button("AddressLookup"),
  {
    type: "row",
    fields: [
      {
        name: "postcode",
        type: "text",
        label: { nl: "Postcode", en: "Postcode" },
        validate: postcode,
        hooks: { beforeChange: [({ value }) => formatPostcode(value)] },
        admin: {
          placeholder: "1012 AB",
          width: "50%",
          components: {
            Field: "/cms/components/FormattedInputs#PostcodeInput",
          },
        },
      },
      {
        name: "district",
        type: "select",
        label: { nl: "Stadsdeel", en: "District" },
        required: true,
        options: DISTRICTS,
        // Otherwise the width depends on the chosen district
        admin: { width: "50%" },
      },
    ],
  },
];
