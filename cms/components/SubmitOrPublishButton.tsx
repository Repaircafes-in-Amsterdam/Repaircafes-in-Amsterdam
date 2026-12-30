"use client";

import {
  FormSubmit,
  PublishButton,
  toast,
  useAuth,
  useFormFields,
  useFormModified,
  useTranslation,
} from "@payloadcms/ui";
import { isOrganiser } from "../access";
import type { User } from "../payload-types";
import { useSaveDraft } from "./useSaveDraft";

/** Payload's button to publish, but organisers submit for approval instead. */
export default function SubmitOrPublishButton() {
  const { user } = useAuth<User>();
  return isOrganiser(user) ? <SubmitButton /> : <PublishButton />;
}

function SubmitButton() {
  const { i18n } = useTranslation();
  const isModified = useFormModified();
  const approval = useFormFields(([fields]) => fields.approval?.value);
  const status = useFormFields(([fields]) => fields._status?.value);
  const saveDraft = useSaveDraft();

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  // What's saved after submitting is included, so there's no need to submit it again
  const isSubmitted = approval === "submitted";
  const hasChanges = isModified || status === "draft";

  const submit = async () => {
    const isSaved = await saveDraft({
      approval: "submit",
      isSilent: true,
    });
    if (isSaved)
      toast.success(
        translate("Ingediend ter goedkeuring", "Submitted for approval"),
      );
  };

  return (
    <FormSubmit
      buttonId="action-submit-for-approval"
      disabled={isSubmitted || !hasChanges}
      onClick={submit}
      size="medium"
      type="button"
    >
      {isSubmitted
        ? translate("Wacht op goedkeuring", "Waiting for approval")
        : translate("Indienen ter goedkeuring", "Submit for approval")}
    </FormSubmit>
  );
}
