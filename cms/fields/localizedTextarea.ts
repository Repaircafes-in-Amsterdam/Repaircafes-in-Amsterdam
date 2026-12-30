import type { TextareaField } from "payload";

/** Shows whether the text is translated. Needs the translations field in the collection. */
export const translationComponents = {
  afterInput: ["/cms/components/Translations#TranslationNotice"],
  Error: "/cms/components/Translations#TranslationError",
};

/** A text per language, with a notice when one of them is missing. */
export const localizedTextarea = (field: Omit<TextareaField, "type">) =>
  ({
    ...field,
    type: "textarea",
    localized: true,
    admin: { ...field.admin, components: translationComponents },
  }) as TextareaField;
