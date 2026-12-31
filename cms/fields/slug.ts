import {
  type CollectionBeforeValidateHook,
  type FieldAccess,
  type FieldHook,
  slugField,
  type TextField,
  type TextFieldSingleValidation,
  ValidationError,
} from "payload";
import { text } from "payload/shared";
import slugify from "slugify";
import { adminField, notForOrganisers } from "../access";
import { keepDonationUrls } from "../hooks/donations";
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
  /** Who can change it afterwards, by hand or by generating it again */
  update?: FieldAccess,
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
      fields: row.fields.map((field) => {
        // The other one is generateSlug
        if (field.type !== "text" && field.type !== "checkbox") return field;
        const access = update ? { update } : field.access;
        return field.type === "text"
          ? ({ ...field, access, ...override(field) } as typeof field)
          : { ...field, access };
      }),
    }),
  });

export const slug = slugFrom("name", () => ({
  validate: validateSlug,
  // Not when validating, a generated one isn't there yet then
  hooks: { beforeChange: [keepDonationUrls] },
}));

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
export const pageSlug = slugFrom(
  "title",
  ({ admin }) => ({
    validate: emptyWhileEditing(validatePageSlug),
    hooks: { beforeChange: [refuseUnusable] },
    admin: { ...admin, components: { Field: "/cms/components/PageSlugInput" } },
  }),
  adminField,
);

/**
 * Keeps the current slug when someone who can't change it restores a version. Payload removes it then,
 * and refuses to restore something without a slug.
 */
export const keepSlugWhenRestoring: CollectionBeforeValidateHook = ({
  data,
  originalDoc,
  req,
}) =>
  req.context.isRestoringVersion && data && data.slug === undefined
    ? { ...data, slug: originalDoc?.slug }
    : data;
