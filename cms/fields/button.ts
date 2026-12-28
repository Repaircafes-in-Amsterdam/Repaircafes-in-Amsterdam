import type { Field } from "payload";

/** A button, or something else without data of its own, by the name of its component in `cms/components`. */
export const button = (name: string): Field => ({
  name,
  type: "ui",
  admin: {
    components: { Field: `/cms/components/${name}` },
    disableBulkEdit: true,
    disableListColumn: true,
  },
});
