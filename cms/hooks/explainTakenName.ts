import { getTranslation } from "@payloadcms/translations";
import type {
  CollectionConfig,
  LabelFunction,
  StaticLabel,
  ValidationFieldError,
} from "payload";
import { isOrganiser } from "../access";

type AfterErrorHook = NonNullable<
  NonNullable<CollectionConfig["hooks"]>["afterError"]
>[number];

/**
 * Two can't have the same slug, but Payload then only says "slug" is invalid. That's generated from the
 * name, so explain it for the name. Likely when an organiser adds a Repair Café that's already there.
 */
export const explainTakenName: AfterErrorHook = ({
  collection,
  error,
  req,
  result,
}) => {
  const { errors } = ((error as { data?: unknown }).data ?? {}) as {
    errors?: ValidationFieldError[];
  };
  if (
    !collection ||
    errors?.length !== 1 ||
    errors[0].path !== "slug" ||
    errors[0].message !== req.t("error:valueMustBeUnique")
  )
    return;

  const label = getTranslation(
    collection.labels.singular as LabelFunction | StaticLabel,
    req.i18n,
  );
  const isDutch = req.i18n.language === "nl";
  const taken = isDutch
    ? `Er is al een ${label} met deze naam of slug.`
    : `There's already a ${label} with this name or slug.`;
  const takenForOrganiser = isDutch
    ? `Er is al een ${label} met deze naam. Hoort die bij jullie? Vraag een communitymanager dan om je toegang te geven. Kies anders een andere naam.`
    : `There's already a ${label} with this name. Is it yours? Then ask a community manager for access. Otherwise choose another name.`;
  const message = isOrganiser(req.user) ? takenForOrganiser : taken;
  return {
    response: {
      ...result,
      errors: [
        {
          name: "ValidationError",
          data: {
            collection: collection.slug,
            errors: [{ message, path: collection.admin?.useAsTitle ?? "name" }],
          },
          message,
        },
      ],
    },
  };
};
