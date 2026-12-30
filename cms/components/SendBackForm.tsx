"use client";

import {
  Button,
  Drawer,
  TextareaInput,
  toast,
  useDocumentInfo,
  useModal,
  useTranslation,
} from "@payloadcms/ui";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { MAX_MESSAGE_LENGTH } from "../fields/approval";
import { useSaveDraft } from "./useSaveDraft";

/** A button for community managers that opens a form to send feedback, so an organiser can change what they submitted. */
export default function SendBackForm() {
  const { i18n } = useTranslation();
  const { id } = useDocumentInfo();
  const { closeModal, openModal } = useModal();
  const saveDraft = useSaveDraft();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;
  const slug = `send-back-${id}`;
  const label = translate("Commentaar sturen", "Send feedback");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // The page is a form too, and events of a drawer also reach that one
    event.stopPropagation();
    const text = message.trim();
    if (!text || text.length > MAX_MESSAGE_LENGTH) {
      setError(
        translate(
          `Vul commentaar in, van maximaal ${MAX_MESSAGE_LENGTH} tekens.`,
          `Enter feedback, of at most ${MAX_MESSAGE_LENGTH} characters.`,
        ),
      );
      return;
    }
    setError(undefined);
    setIsSending(true);
    const isSaved = await saveDraft({
      approval: "send-back",
      overrides: { approvalMessage: text },
      isSilent: true,
    });
    setIsSending(false);
    // Payload shows what went wrong
    if (!isSaved) return;
    closeModal(slug);
    toast.success(translate("Commentaar verstuurd", "Feedback sent"));
  };

  return (
    <>
      <Button
        buttonStyle="secondary"
        margin={false}
        size="medium"
        onClick={() => openModal(slug)}
      >
        {/* The dots, since it doesn't send anything yet */}
        {label}…
      </Button>
      <Drawer slug={slug} title={label}>
        <form className="invite-form" onSubmit={submit}>
          <p>
            {translate(
              "De organisatoren krijgen je commentaar per e-mail en zien het boven het formulier. Daarna kunnen ze het aanpassen en opnieuw indienen. Hun antwoord op de e-mail gaat naar jou.",
              "The organisers get your feedback by email and see it above the form. After that they can change it and submit it again. Their reply to the email goes to you.",
            )}
          </p>
          <TextareaInput
            path="send-back-message"
            label={translate("Wat moet er anders?", "What should change?")}
            required
            rows={6}
            value={message}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
              setMessage(event.target.value)
            }
          />
          {error && (
            <p role="alert" className="invite-form__error">
              {error}
            </p>
          )}
          <Button type="submit" margin={false} disabled={isSending}>
            {label}
          </Button>
        </form>
      </Drawer>
    </>
  );
}
