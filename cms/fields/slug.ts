import {
  type FieldHook,
  slugField,
  type TextField,
  ValidationError,
} from "payload";
import slugify from "slugify";
import { adminField } from "../access";
import { pageSlug as validatePageSlug } from "./validators";

type SlugFieldOptions = NonNullable<Parameters<typeof slugField>[0]>;

// Generated from the name when something is first saved. After that it only
// changes when edited by hand, so renaming doesn't break the URL.
const slugFrom = (
  useAsSlug: string,
  overrides?: SlugFieldOptions["overrides"],
) =>
  slugField({
    useAsSlug,
    position: "sidebar",
    slugify: ({ valueToSlugify }) =>
      slugify(String(valueToSlugify ?? ""), { lower: true, strict: true }) ||
      undefined,
    overrides,
  });

export const slug = slugFrom("name");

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
export const pageSlug = slugFrom("title", (row) => {
  const [generateSlug, field] = row.fields as [TextField, TextField];
  return {
    ...row,
    fields: [
      generateSlug,
      {
        ...field,
        access: { update: adminField },
        validate: validatePageSlug,
        hooks: { beforeChange: [refuseUnusable] },
        admin: {
          ...field.admin,
          components: { Field: "/cms/components/PageSlugInput" },
        },
      } as TextField,
    ],
  };
});
