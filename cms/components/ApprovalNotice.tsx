"use client";

import {
  useAuth,
  useConfig,
  useDocumentInfo,
  useFormFields,
  useTranslation,
} from "@payloadcms/ui";
import { isManager } from "../access";
import type { Approval } from "../fields/approval";
import type { User } from "../payload-types";
import SendBackForm from "./SendBackForm";

const TEXTS = {
  nl: {
    organiser: {
      submitted:
        "Dit wacht op goedkeuring door een communitymanager. Je krijgt daar een e-mail over. Wat je intussen nog opslaat, wordt ook meegenomen.",
      "sent-back":
        "Dit is nog niet goedgekeurd. Pas het aan en dien het opnieuw in.",
      draft:
        "Wat je hebt opgeslagen staat nog niet op de website. Dien het in ter goedkeuring als het klaar is.",
    },
    manager: {
      submitted:
        "Een organisator heeft wijzigingen ingediend ter goedkeuring. Publiceren keurt ze goed en zet ze op de website. Moet er nog iets anders? Stuur dan commentaar.",
      "sent-back":
        "De organisatoren hebben commentaar gekregen en passen dit nog aan. Publiceren zet hun huidige wijzigingen op de website.",
      draft:
        "Er zijn wijzigingen die nog niet op de website staan. Publiceren zet ze ook op de website.",
    },
    managerOfHidden: {
      submitted:
        "Een organisator heeft dit ingediend ter goedkeuring. Publiceren keurt het goed en maakt het zichtbaar voor bezoekers. Moet er nog iets anders? Stuur dan commentaar.",
      "sent-back":
        "De organisatoren hebben commentaar gekregen en passen dit nog aan. Publiceren maakt het nu al zichtbaar voor bezoekers.",
      draft:
        "Dit staat nu niet op de website. Publiceren maakt het zichtbaar voor bezoekers.",
    },
    message: "Commentaar",
    seeChanges: "Bekijk wat er veranderd is",
    previousMessage: "Eerder commentaar",
  },
  en: {
    organiser: {
      submitted:
        "This is waiting for approval by a community manager. You'll get an email about it. What you still save in the meantime is included.",
      "sent-back": "This isn't approved yet. Change it and submit it again.",
      draft:
        "What you saved isn't on the website yet. Submit it for approval when it's ready.",
    },
    manager: {
      submitted:
        "An organiser submitted changes for approval. Publishing approves them and puts them on the website. Does something still need to change? Then send feedback.",
      "sent-back":
        "The organisers got feedback and still have to change this. Publishing puts their current changes on the website.",
      draft:
        "There are changes that aren't on the website yet. Publishing also puts them on the website.",
    },
    managerOfHidden: {
      submitted:
        "An organiser submitted this for approval. Publishing approves it and makes it visible to visitors. Does something still need to change? Then send feedback.",
      "sent-back":
        "The organisers got feedback and still have to change this. Publishing makes it visible to visitors right away.",
      draft:
        "This isn't on the website now. Publishing makes it visible to visitors.",
    },
    message: "Feedback",
    seeChanges: "See what changed",
    previousMessage: "Earlier feedback",
  },
};

/** At the top of the form: what's waiting, and what publishing does. See cms/hooks/approval.ts. */
export default function ApprovalNotice() {
  const { i18n } = useTranslation();
  const { user } = useAuth<User>();
  const { config } = useConfig();
  const { collectionSlug, hasPublishedDoc, id, unpublishedVersionCount } =
    useDocumentInfo();
  const approval = useFormFields(
    ([fields]) => fields.approval?.value as Approval | null | undefined,
  );
  const message = useFormFields(
    ([fields]) => fields.approvalMessage?.value as string | null | undefined,
  );
  const status = useFormFields(([fields]) => fields._status?.value);
  if (!id) return null;

  const t = TEXTS[i18n.language === "nl" ? "nl" : "en"];
  const forManager = isManager(user);
  // Organisers can't read the versions, so Payload doesn't know for them
  const hasChanges = forManager
    ? hasPublishedDoc && unpublishedVersionCount > 0
    : status === "draft";
  // New, or taken off the website
  const isHidden = !hasPublishedDoc;
  const state =
    approval ?? (hasChanges || (forManager && isHidden) ? "draft" : undefined);
  if (!state) return null;

  // While it's submitted, only for who checks whether it's solved
  const showMessage = message && (approval === "sent-back" || forManager);
  return (
    <section className="field-type approval-notice" data-state={state}>
      <p>
        {
          t[
            !forManager ? "organiser" : isHidden ? "managerOfHidden" : "manager"
          ][state]
        }
      </p>
      {forManager && !isHidden && (
        <a
          href={`${config.serverURL}${config.routes.api}/${collectionSlug}/${id}/changes`}
        >
          {t.seeChanges}
        </a>
      )}
      {showMessage && (
        <>
          <strong>
            {approval === "sent-back" ? t.message : t.previousMessage}
          </strong>
          <blockquote>{message}</blockquote>
        </>
      )}
      {forManager && approval === "submitted" && <SendBackForm />}
    </section>
  );
}
