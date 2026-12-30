import {
  type FieldHook,
  slugField,
  type TextField,
  type TextFieldSingleValidation,
  ValidationError,
} from "payload";
import { text } from "payload/shared";
import slugify from "slugify";
import { adminField, notForOrganisers } from "../access";
import { pageSlug as validatePageSlug } from "./validators";

/** While editing it can still be empty, it's generated when saving. Without this the form asks for it. */
const emptyWhileEditing =
  (validate: TextFieldSingleValidation): TextFieldSingleValidation =>
  (value, options) =>
    !value && options.event === "onChange" ? true : validate(value, options);

export const validateSlug = emptyWhileEditing(text);

// Generated from the name when something is first saved. After that it only
// changes when edited by hand, so renaming doesn't break the URL.
const slugFrom = (
  useAsSlug: string,
  override: (field: TextField) => Partial<TextField>,
) =>
  slugField({
    useAsSlug,
    position: "sidebar",
    slugify: ({ valueToSlugify }) =>
      slugify(String(valueToSlugify ?? ""), { lower: true, strict: true }) ||
      undefined,
    overrides: (row) => ({
      ...row,
      admin: { ...row.admin, condition: notForOrganisers },
      fields: row.fields.map((field) =>
        "name" in field && field.name === "slug" && field.type === "text"
          ? ({ ...field, ...override(field) } as typeof field)
          : field,
      ),
    }),
  });

export const slug = slugFrom("name", () => ({ validate: validateSlug }));

/**
 * Refuses a slug that can't be used, also in a draft. A generated one isn't there yet when the draft is
 * validated, and only admins could change it afterwards.
 */
const refuseUnusable: FieldHook = ({ collection, req, value }) => {
  const message = validatePageSlug(value, { req } as Parameters<
    typeof validatePageSlug
  >[1]);
  if (typeof message !== "string") return;
  throw new ValidationError(
    {
      collection: collection?.slug,
      errors: [{ label: `Slug → ${message}`, message, path: "slug" }],
      req,
    },
    req.t,
  );
};

// Pages are at the root of the website, next to its other pages
export const pageSlug = slugFrom("title", ({ admin }) => ({
  access: { update: adminField },
  validate: emptyWhileEditing(validatePageSlug),
  hooks: { beforeChange: [refuseUnusable] },
  admin: { ...admin, components: { Field: "/cms/components/PageSlugInput" } },
}));
