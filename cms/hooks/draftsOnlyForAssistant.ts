import { APIError, type CollectionBeforeOperationHook } from "payload";
import { isAssistant } from "../access";

/**
 * An assistant only saves drafts of one document at a time, so a person always checks what gets on the
 * website. It refuses the rest, instead of quietly making a draft of it. Without "draft" an update would
 * publish, or take something off the website.
 */
export const draftsOnlyForAssistant: CollectionBeforeOperationHook = ({
  args,
  operation,
  req,
}) => {
  if (!isAssistant(req.user)) return;

  const refuse = (message: string) => {
    // Public, otherwise it's only "Something went wrong"
    throw new APIError(message, 403, undefined, true);
  };

  // An older version can have other contact persons, and an assistant wouldn't see that it changes them
  if (operation === "restoreVersion" || operation === "delete")
    refuse("An assistant can't restore versions or delete anything");
  if (operation !== "create" && operation !== "update") return;

  const options = args as Record<string, unknown> & {
    data?: { _status?: unknown };
  };
  if (options.duplicateFromID) refuse("An assistant can't duplicate documents");
  if (operation === "update" && !options.id)
    refuse("An assistant can only update one document at a time");
  if (
    options.draft !== true ||
    (options.data?._status && options.data._status !== "draft") ||
    options.publishAllLocales ||
    options.publishSpecificLocale ||
    options.unpublishAllLocales
  )
    refuse("An assistant can only save drafts, add ?draft=true");
};
