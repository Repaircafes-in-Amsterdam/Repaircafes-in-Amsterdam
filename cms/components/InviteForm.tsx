"use client";

import {
  Button,
  Drawer,
  SelectInput,
  TextInput,
  type TextInputProps,
  toast,
  useAuth,
  useConfig,
  useModal,
  useTranslation,
} from "@payloadcms/ui";
import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import { isAdmin } from "../access";
import type { CollectionWithPages } from "../pagePaths";
import type { Cafe, Festival, User } from "../payload-types";
import { DEFAULT_ROLE, roles, type Role } from "../roles";

type Links = Record<CollectionWithPages, string[]>;

type Props = {
  /** Unique on the page */
  slug: string;
  label: string;
  /** For pages where inviting someone isn't the main thing to do */
  isSecondary?: boolean;
  /** What they become an organiser of. Without it the form asks for a role and what they organise. */
  organiserOf?: { collection: CollectionWithPages; id: number | string };
  onInvited: () => void;
};

const NO_LINKS: Links = { cafes: [], festivals: [] };

/** A button that opens a form to invite someone, see cms/invite.ts. */
export default function InviteForm({
  slug,
  label,
  isSecondary = false,
  organiserOf,
  onInvited,
}: Props) {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const { user } = useAuth<User>();
  const { closeModal, openModal } = useModal();
  // The only role others can invite
  const defaultRole =
    organiserOf || !isAdmin(user) ? "organiser" : DEFAULT_ROLE;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(defaultRole);
  const [links, setLinks] = useState(NO_LINKS);
  const [error, setError] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  const isDutch = i18n.language === "nl";
  const translate = (nl: string, en: string) => (isDutch ? nl : en);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // The page of a Repair Café is a form too, and events of a drawer also reach that one
    event.stopPropagation();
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
          body: JSON.stringify({
            name,
            email,
            role,
            ...(organiserOf
              ? { [organiserOf.collection]: [organiserOf.id] }
              : links),
          }),
        },
      );
      const result: { error?: string; message?: string } =
        await response.json();
      if (!response.ok) {
        setError(result.error ?? failed);
        return;
      }
      toast.success(result.message);
      closeModal(slug);
      setName("");
      setEmail("");
      setRole(defaultRole);
      setLinks(NO_LINKS);
      onInvited();
    } catch {
      setError(failed);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Button
        buttonStyle={isSecondary ? "secondary" : "primary"}
        margin={false}
        size="medium"
        onClick={() => openModal(slug)}
      >
        {label}
      </Button>
      <Drawer slug={slug} title={label}>
        <form className="invite-form" onSubmit={submit}>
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
            // For the keyboard of phones. The input gets all of these, but the type only knows autoComplete.
            htmlAttributes={
              {
                autoCapitalize: "none",
                autoComplete: "off",
                inputMode: "email",
              } as TextInputProps["htmlAttributes"]
            }
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setEmail(event.target.value)
            }
          />
          {!organiserOf && isAdmin(user) && (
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
          )}
          {!organiserOf && role === "organiser" && (
            <LinkFields links={links} onChange={setLinks} />
          )}
          {role === "assistant" && (
            <p>
              {translate(
                "Voor AI. Een assistent kan alleen concepten opslaan en ziet geen contactpersonen. Er wordt geen e-mail verstuurd, het adres hoeft niet te bestaan.",
                "For AI. An assistant can only save drafts and doesn't see contact persons. No email is sent, the address doesn't have to exist.",
              )}
            </p>
          )}
          {error && (
            <p role="alert" className="invite-form__error">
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
    </>
  );
}

/** To pick the Repair Cafés and festivals, also the hidden ones. */
function LinkFields({
  links,
  onChange,
}: {
  links: Links;
  onChange: (links: Links) => void;
}) {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const [options, setOptions] =
    useState<Record<CollectionWithPages, { value: string; label: string }[]>>();
  const [hasFailed, setHasFailed] = useState(false);
  const { api } = config.routes;
  const { serverURL } = config;

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  useEffect(() => {
    const controller = new AbortController();
    const find = async (
      collection: CollectionWithPages,
      params: Record<string, string> = {},
    ) => {
      const query = new URLSearchParams({
        depth: "0",
        draft: "true",
        limit: "0",
        sort: "name",
        "select[name]": "true",
        ...params,
      });
      const response = await fetch(
        `${serverURL}${api}/${collection}?${query}`,
        {
          credentials: "include",
          signal: controller.signal,
        },
      );
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const { docs }: { docs: Pick<Cafe | Festival, "id" | "name">[] } =
        await response.json();
      return docs.map(({ id, name }) => ({
        value: String(id),
        label: name || `ID ${id}`,
      }));
    };
    Promise.all([
      find("cafes"),
      // Past ones don't need an organiser
      find("festivals", {
        "where[dates.date][greater_than_equal]": new Date()
          .toISOString()
          .slice(0, 10),
      }),
    ])
      .then(([cafes, festivals]) => setOptions({ cafes, festivals }))
      .catch(() => {
        if (!controller.signal.aborted) setHasFailed(true);
      });
    return () => controller.abort();
  }, [api, serverURL]);

  const select = (collection: CollectionWithPages, label: string) => (
    <SelectInput
      name={`invite-${collection}`}
      path={`invite-${collection}`}
      label={label}
      hasMany
      options={options?.[collection] ?? []}
      value={links[collection]}
      onChange={(selected) =>
        onChange({
          ...links,
          [collection]: (Array.isArray(selected)
            ? selected
            : selected
              ? [selected]
              : []
          ).map(({ value }) => String(value)),
        })
      }
    />
  );

  return (
    <>
      {select("cafes", "Repair Cafés")}
      {select(
        "festivals",
        translate("Komende festivals", "Upcoming festivals"),
      )}
      <p>
        {hasFailed
          ? translate(
              "De Repair Cafés en festivals konden niet worden geladen. Voeg ze later toe aan het account.",
              "The Repair Cafés and festivals couldn't be loaded. Add them to the account later.",
            )
          : translate(
              "Staat het er nog niet bij? Laat het dan leeg, je kunt het later toevoegen aan het account.",
              "Isn't it there yet? Leave it empty, you can add it to the account later.",
            )}
      </p>
    </>
  );
}
