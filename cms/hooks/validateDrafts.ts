import { getTranslation } from "@payloadcms/translations";
import {
  type CollectionBeforeValidateHook,
  type TextFieldSingleValidation,
  ValidationError,
  type ValidationFieldError,
} from "payload";

// Payload doesn't validate drafts at all, so they can be incomplete. But what is filled in should be
// right, like links and email addresses. Skips what didn't change, so an older mistake doesn't get in
// the way of other edits or of unpublishing. Publishing still checks everything.
export const validateDrafts: CollectionBeforeValidateHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (data?._status !== "draft") return data;

  const errors: ValidationFieldError[] = [];
  for (const field of collection.flattenedFields) {
    if (field.type !== "text" && field.type !== "email") continue;
    const value = data[field.name];
    if (
      field.required ||
      field.virtual ||
      !field.validate ||
      !value ||
      value === originalDoc?.[field.name]
    )
      continue;

    const validate = field.validate as TextFieldSingleValidation;
    const result = await validate(value, {
      ...field,
      data,
      siblingData: data,
      operation,
      req,
    } as Parameters<TextFieldSingleValidation>[1]);
    if (result !== true)
      errors.push({
        // The admin only shows the labels for drafts, not the messages next to the fields
        label: `${getTranslation(field.label || field.name, req.i18n)} → ${result}`,
        message: result,
        path: field.name,
      });
  }
  if (errors.length)
    throw new ValidationError(
      { collection: collection.slug, errors, req },
      req.t,
    );
  return data;
};
