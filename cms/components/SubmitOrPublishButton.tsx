"use client";

import {
  FormSubmit,
  PublishButton,
  toast,
  useAuth,
  useForm,
  useFormFields,
  useFormModified,
  useTranslation,
} from "@payloadcms/ui";
import { useEffect, useRef } from "react";
import { isOrganiser } from "../access";
import type { User } from "../payload-types";
import { useSaveDraft } from "./useSaveDraft";

/** Payload's button to publish, but organisers submit for approval instead. */
export default function SubmitOrPublishButton() {
  const { user } = useAuth<User>();
  return isOrganiser(user) ? <SubmitButton /> : <PublishButton />;
}

/**
 * For a draft Payload only shows what's wrong in a message that disappears. This also marks the fields and
 * the tabs they're on, until they're right.
 */
function useShowErrors() {
  const { dispatchFields, setSubmitted } = useForm();
  const hasErrors = useFormFields(([fields]) =>
    Object.values(fields).some(({ valid }) => valid === false),
  );
  const isRefused = useRef(false);

  // The form checks itself in the background while typing. When it started that before submitting, the
  // result can arrive later and clear the errors. A change makes it check again, and this field is one
  // that isn't shown or saved.
  useEffect(() => {
    if (!isRefused.current || hasErrors) return;
    isRefused.current = false;
    dispatchFields({ type: "UPDATE", path: "approval", valid: false });
  }, [dispatchFields, hasErrors]);

  return () => {
    setSubmitted(true);
    isRefused.current = true;
  };
}

function SubmitButton() {
  const { i18n } = useTranslation();
  const isModified = useFormModified();
  const approval = useFormFields(([fields]) => fields.approval?.value);
  const status = useFormFields(([fields]) => fields._status?.value);
  const saveDraft = useSaveDraft();
  const showErrors = useShowErrors();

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
    else showErrors();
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
