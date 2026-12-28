import { type CollectionBeforeValidateHook, ValidationError } from "payload";
import { describeRRuleProblem } from "../fields/rrule";
import type { Cafe } from "../payload-types";

/**
 * Refuses rules that aren't right in drafts too. Payload doesn't validate those, so half of a Repair
 * Café can be saved, and that should stay possible. But a wrong rule would go unnoticed.
 */
export const checkDraftRules: CollectionBeforeValidateHook<Cafe> = ({
  collection,
  data,
  req,
}) => {
  // Validated by the field itself, together with all others
  if (!data || data._status === "published") return data;

  const errors = (data.openingTimes ?? []).flatMap(({ rrule }, index) => {
    const message = rrule && describeRRuleProblem(rrule, req.i18n.language);
    return message
      ? [
          {
            label: { nl: "Dagen (RRule)", en: "Days (RRule)" },
            message,
            path: `openingTimes.${index}.rrule`,
          },
        ]
      : [];
  });
  if (errors.length)
    throw new ValidationError(
      { collection: collection.slug, errors, req },
      req.t,
    );
  return data;
};
