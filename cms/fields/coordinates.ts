import type { Field, NumberFieldSingleValidation } from "payload";

// Roughly the Netherlands. Also catches swapping the two.
const LATITUDE = { min: 50.7, max: 53.6 };
const LONGITUDE = { min: 3.3, max: 7.3 };

const between =
  ({ min, max }: { min: number; max: number }): NumberFieldSingleValidation =>
  (value, { required, req: { i18n, t } }) => {
    if (value === null || value === undefined)
      return required ? t("validation:required") : true;
    if (value >= min && value <= max) return true;
    return i18n.language === "nl"
      ? `Vul een getal in tussen ${min} en ${max}`
      : `Enter a number between ${min} and ${max}`;
  };

// Two numbers instead of Payload's point field, which needs the PostGIS extension
export const coordinateFields: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "latitude",
        type: "number",
        label: { nl: "Breedtegraad", en: "Latitude" },
        required: true,
        validate: between(LATITUDE),
        admin: { placeholder: "52.371616", step: 0.000001 },
      },
      {
        name: "longitude",
        type: "number",
        label: { nl: "Lengtegraad", en: "Longitude" },
        required: true,
        validate: between(LONGITUDE),
        admin: { placeholder: "4.889102", step: 0.000001 },
      },
    ],
  },
];
