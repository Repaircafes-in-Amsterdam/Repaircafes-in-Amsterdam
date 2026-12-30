import { APIError, type CollectionBeforeOperationHook } from "payload";
import { isAssistant, isOrganiser } from "../access";

/**
 * An assistant and organisers only save drafts, so a community manager always checks what gets on the
 * website. It refuses the rest, instead of quietly making a draft of it. Without "draft" an update would
 * publish, or take something off the website.
 */
export const draftsOnly: CollectionBeforeOperationHook = ({
  args,
  operation,
  req,
}) => {
  const isForAssistant = isAssistant(req.user);
  if (!isForAssistant && !isOrganiser(req.user)) return;

  const refuse = (message: string) => {
    // Public, otherwise it's only "Something went wrong"
    throw new APIError(message, 403, undefined, true);
  };
  // Only organisers use the admin, which shows this
  const refuseOrganiser = () =>
    refuse(
      req.i18n.language === "nl"
        ? "Organisatoren kunnen alleen concepten opslaan. Een communitymanager zet ze na goedkeuring op de website."
        : "Organisers can only save drafts. A community manager puts them on the website after approval.",
    );

  // An older version can have other internal fields, and they wouldn't see that it changes them
  if (operation === "restoreVersion" || operation === "delete") {
    if (!isForAssistant) refuseOrganiser();
    refuse("An assistant can't restore versions or delete anything");
  }
  if (operation !== "create" && operation !== "update") return;

  const options = args as Record<string, unknown> & {
    data?: { _status?: unknown };
  };
  if (isForAssistant && options.duplicateFromID)
    refuse("An assistant can't duplicate documents");
  if (isForAssistant && operation === "update" && !options.id)
    refuse("An assistant can only update one document at a time");
  if (
    options.draft !== true ||
    (options.data?._status && options.data._status !== "draft") ||
    options.publishAllLocales ||
    options.publishSpecificLocale ||
    options.unpublishAllLocales
  ) {
    if (!isForAssistant) refuseOrganiser();
    refuse("An assistant can only save drafts, add ?draft=true");
  }
};
