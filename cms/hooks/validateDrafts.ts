import { getTranslation } from "@payloadcms/translations";
import {
  type CollectionBeforeValidateHook,
  type FlattenedField,
  type LabelFunction,
  type PayloadRequest,
  type StaticLabel,
  type TextFieldSingleValidation,
  ValidationError,
  type ValidationFieldError,
} from "payload";
import { isSubmitting } from "./approval";

type Values = Record<string, unknown>;

type Level = {
  fields: FlattenedField[];
  values: Values;
  /** What's saved now */
  original?: Values;
  path?: string;
  /** Like "Openingstijd 2 → " */
  label?: string;
};

const VALIDATED = ["text", "email", "number", "date"];

/** Also what's required, for a draft that has to be complete */
const VALIDATED_WHEN_COMPLETE = [...VALIDATED, "textarea", "select"];

/**
 * Payload doesn't validate drafts at all, so half of a Repair Café can be saved. That should stay
 * possible, but what is filled in should be right, otherwise a mistake goes unnoticed. Older mistakes
 * are left alone, so they don't get in the way of other edits.
 *
 * A draft that's submitted for approval has to be complete, otherwise it can't be published. The
 * translations are checked by cms/fields/translations.ts.
 */
export const validateDrafts: CollectionBeforeValidateHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  // Validated by the fields themselves
  if (!data || data._status === "published") return data;

  const errors: ValidationFieldError[] = [];
  const mustBeComplete = isSubmitting(req);
  const types = mustBeComplete ? VALIDATED_WHEN_COMPLETE : VALIDATED;

  const validate = async (
    field: FlattenedField,
    siblingData: Values,
  ): Promise<string | true> => {
    if (!("validate" in field) || !field.validate) return true;
    const run = field.validate as unknown as TextFieldSingleValidation;
    return run(
      siblingData[field.name] as string,
      {
        ...field,
        data,
        siblingData,
        operation,
        req,
      } as unknown as Parameters<TextFieldSingleValidation>[1],
    );
  };

  const addError = (
    field: FlattenedField,
    path: string,
    label: string,
    message: string,
  ) => {
    const name = translate(
      "label" in field ? field.label : undefined,
      field.name,
      req,
    );
    errors.push({
      // The admin only shows the labels for drafts, not the messages next to the fields
      label: `${label}${name} → ${message}`,
      message,
      path: path + field.name,
    });
  };

  const check = async ({
    fields,
    values,
    original,
    path = "",
    label = "",
  }: Level): Promise<void> => {
    for (const field of fields) {
      const value = values[field.name];
      const originalValue = original?.[field.name];
      const isEmpty = value === undefined || value === null || value === "";
      // An empty slug still gets generated from the name
      if (isEmpty && (!mustBeComplete || field.name === "slug")) continue;

      if (field.type === "group") {
        await check({
          fields: field.flattenedFields,
          values: (value ?? {}) as Values,
          original: originalValue as Values | undefined,
          path: `${path}${field.name}.`,
          label,
        });
      } else if (field.type === "array" || field.type === "blocks") {
        // Something else, like from the API, is refused by Payload itself
        if (!isEmpty && !Array.isArray(value)) continue;
        const originalRows = (originalValue ?? []) as Values[];
        const rows = (value ?? []) as Values[];
        if (mustBeComplete && !rows.length) {
          const message = await validate(field, values);
          if (message !== true) addError(field, path, label, message);
        }
        for (const [index, row] of rows.entries()) {
          const type =
            field.type === "array"
              ? field
              : field.blocks.find(({ slug }) => slug === row.blockType);
          if (!type) continue;
          const rowLabel = translate(type.labels?.singular, field.name, req);
          await check({
            fields: type.flattenedFields,
            values: row,
            original: originalRows.find(({ id }) => id && id === row.id),
            path: `${path}${field.name}.${index}.`,
            label: `${label}${rowLabel} ${index + 1} → `,
          });
        }
      } else if (
        types.includes(field.type) &&
        !("virtual" in field && field.virtual)
      ) {
        const message = await validate(field, values);
        if (message === true) continue;
        // Not only whether the value changed: an end time can also become wrong by its start time
        if (
          !mustBeComplete &&
          original &&
          value === originalValue &&
          (await validate(field, original)) !== true
        )
          continue;
        addError(field, path, label, message);
      }
    }
  };

  await check({
    fields: collection.flattenedFields,
    values: data,
    original: originalDoc,
  });
  if (errors.length)
    throw new ValidationError(
      { collection: collection.slug, errors, req },
      req.t,
    );
  return data;
};

function translate(
  label: unknown,
  name: string,
  { i18n }: PayloadRequest,
): string {
  return label
    ? String(getTranslation(label as LabelFunction | StaticLabel, i18n))
    : name;
}
