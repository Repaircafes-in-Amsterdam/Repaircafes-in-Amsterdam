import type { TextareaField } from "payload";

/** A text per language, with a notice when one of them is missing. Needs the translations field in the collection. */
export const localizedTextarea = (field: Omit<TextareaField, "type">) =>
  ({
    ...field,
    type: "textarea",
    localized: true,
    admin: {
      ...field.admin,
      components: {
        afterInput: ["/cms/components/Translations#TranslationNotice"],
        Error: "/cms/components/Translations#TranslationError",
      },
    },
  }) as TextareaField;
