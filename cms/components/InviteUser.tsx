"use client";

import {
  useDocumentInfo,
  useListDrawerContext,
  useTranslation,
} from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import InviteForm from "./InviteForm";

/** Shown above the list of users, which only admins and community managers can see. */
export default function InviteUser() {
  const { i18n } = useTranslation();
  const { isInDrawer } = useListDrawerContext();
  const { collectionSlug } = useDocumentInfo();
  const router = useRouter();

  // Payload also shows it when editing or picking a user
  if (collectionSlug || isInDrawer) return null;

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  return (
    <div className="invite-user">
      <p>
        {translate(
          "Nodig iemand uit, dan krijgt die een e-mail om zelf een wachtwoord te kiezen.",
          "Invite someone, and they get an email to choose a password themselves.",
        )}
      </p>
      <InviteForm
        slug="invite-user"
        label={translate("Uitnodigen", "Invite")}
        // Shows them in the list
        onInvited={() => router.refresh()}
      />
    </div>
  );
}
