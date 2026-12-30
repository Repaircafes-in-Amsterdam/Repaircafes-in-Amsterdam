import {
  type RowField,
  slugField,
  type TextFieldSingleValidation,
} from "payload";
import { text } from "payload/shared";
import slugify from "slugify";
import { notForOrganisers } from "../access";

/** While editing it can still be empty, it's generated when saving. Without this the form asks for it. */
export const validateSlug: TextFieldSingleValidation = (value, options) =>
  !value && options.event === "onChange" ? true : text(value, options);

// Generated from the name when something is first saved. After that it only
// changes when edited by hand, so renaming doesn't break the URL.
export const slug = slugField({
  useAsSlug: "name",
  position: "sidebar",
  slugify: ({ valueToSlugify }) =>
    slugify(String(valueToSlugify ?? ""), { lower: true, strict: true }) ||
    undefined,
  overrides: (row): RowField => ({
    ...row,
    admin: { ...row.admin, condition: notForOrganisers },
    fields: row.fields.map((field) =>
      "name" in field && field.name === "slug" && field.type === "text"
        ? ({ ...field, validate: validateSlug } as typeof field)
        : field,
    ),
  }),
});
