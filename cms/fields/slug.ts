import { slugField } from "payload";
import slugify from "slugify";

// Generated from the name when something is first saved. After that it only
// changes when edited by hand, so renaming doesn't break the URL.
export const slug = slugField({
  useAsSlug: "name",
  position: "sidebar",
  slugify: ({ valueToSlugify }) =>
    slugify(String(valueToSlugify ?? ""), { lower: true, strict: true }) ||
    undefined,
});
