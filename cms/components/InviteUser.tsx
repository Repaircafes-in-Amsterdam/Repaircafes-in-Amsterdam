"use client";

import {
  Button,
  Drawer,
  SelectInput,
  TextInput,
  toast,
  useConfig,
  useDocumentInfo,
  useListDrawerContext,
  useModal,
  useTranslation,
} from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { DEFAULT_ROLE, roles, type Role } from "../roles";

const DRAWER = "invite-user";

/** Shown above the list of users, which only admins can see. */
export default function InviteUser() {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const { isInDrawer } = useListDrawerContext();
  const { collectionSlug } = useDocumentInfo();
  const { closeModal, openModal } = useModal();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(DEFAULT_ROLE);
  const [error, setError] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  // Payload also shows it when editing or picking a user
  if (collectionSlug || isInDrawer) return null;

  const isDutch = i18n.language === "nl";
  const translate = (nl: string, en: string) => (isDutch ? nl : en);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setError(undefined);
    const failed = translate(
      "Uitnodigen is niet gelukt. Probeer het later nog eens.",
      "Inviting them didn't work. Try again later.",
    );
    try {
      const response = await fetch(
        `${config.serverURL}${config.routes.api}/users/invite`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Accept-Language": i18n.language,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, email, role }),
        },
      );
      const result: { error?: string; message?: string } =
        await response.json();
      if (!response.ok) {
        setError(result.error ?? failed);
        return;
      }
      toast.success(result.message);
      closeModal(DRAWER);
      setName("");
      setEmail("");
      setRole(DEFAULT_ROLE);
      // Shows them in the list
      router.refresh();
    } catch {
      setError(failed);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="invite-user">
      <p>
        {translate(
          "Nodig iemand uit, dan krijgt die een e-mail om zelf een wachtwoord te kiezen.",
          "Invite someone, and they get an email to choose a password themselves.",
        )}
      </p>
      <Button margin={false} size="medium" onClick={() => openModal(DRAWER)}>
        {translate("Uitnodigen", "Invite")}
      </Button>
      <Drawer
        slug={DRAWER}
        title={translate("Gebruiker uitnodigen", "Invite user")}
      >
        <form className="invite-user__form" onSubmit={submit}>
          <TextInput
            path="invite-name"
            label={translate("Naam", "Name")}
            required
            value={name}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setName(event.target.value)
            }
          />
          <TextInput
            path="invite-email"
            label={translate("E-mailadres", "Email address")}
            required
            value={email}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setEmail(event.target.value)
            }
          />
          <SelectInput
            name="invite-role"
            path="invite-role"
            label={translate("Rol", "Role")}
            required
            isClearable={false}
            options={roles.map(({ value, label }) => ({
              value,
              label: isDutch ? label.nl : label.en,
            }))}
            value={role}
            onChange={(option) => {
              if (option && !Array.isArray(option))
                setRole(option.value as Role);
            }}
          />
          {role === "assistant" && (
            <p>
              {translate(
                "Voor AI. Een assistent kan alleen concepten opslaan en ziet geen contactpersonen. Er wordt geen e-mail verstuurd, het adres hoeft niet te bestaan.",
                "For AI. An assistant can only save drafts and doesn't see contact persons. No email is sent, the address doesn't have to exist.",
              )}
            </p>
          )}
          {error && (
            <p role="alert" className="invite-user__error">
              {error}
            </p>
          )}
          <Button type="submit" margin={false} disabled={isSending}>
            {role === "assistant"
              ? translate("Account aanmaken", "Create account")
              : translate("Uitnodiging versturen", "Send invitation")}
          </Button>
        </form>
      </Drawer>
    </div>
  );
}
