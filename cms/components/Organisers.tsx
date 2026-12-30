"use client";

import {
  useAuth,
  useConfig,
  useDocumentInfo,
  useTranslation,
} from "@payloadcms/ui";
import { useEffect, useState } from "react";
import { isManager } from "../access";
import { userStatusOptions } from "../fields/userStatus";
import type { OrganisedCollection } from "../pagePaths";
import type { Cafe, User } from "../payload-types";
import InviteForm from "./InviteForm";

/** Like the theme does for the account menu */
const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

/** Who organises this Repair Café or festival, with their contact details, and a button to invite someone. */
export default function Organisers() {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const { user } = useAuth<User>();
  const { collectionSlug, id } = useDocumentInfo();
  const [organisers, setOrganisers] = useState<User[]>();
  const [hasFailed, setHasFailed] = useState(false);
  // Loads them again when it changes
  const [numInvited, setNumInvited] = useState(0);
  const { admin, api } = config.routes;
  const { serverURL } = config;

  const language = i18n.language === "nl" ? "nl" : "en";
  const translate = (nl: string, en: string) => (language === "nl" ? nl : en);

  // Not from the form, that only has their ids and doesn't know about new ones
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const load = async () => {
      const query = new URLSearchParams({
        depth: "1",
        draft: "true",
        "select[organisers]": "true",
      });
      const response = await fetch(
        `${serverURL}${api}/${collectionSlug}/${id}?${query}`,
        { credentials: "include", signal: controller.signal },
      );
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const { organisers }: Pick<Cafe, "organisers"> = await response.json();
      return (organisers?.docs ?? []).filter((one) => typeof one === "object");
    };
    load()
      .then((loaded) => {
        setOrganisers(loaded);
        setHasFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHasFailed(true);
      });
    return () => controller.abort();
  }, [api, collectionSlug, id, serverURL, numInvited]);

  // Nobody can be linked to it before it's saved
  if (!id || !collectionSlug) return null;

  const collection = collectionSlug as OrganisedCollection;
  // Not what's on the account in the browser, that doesn't know about one they just added
  const canInvite =
    isManager(user) || !!organisers?.some((one) => one.id === user?.id);

  return (
    <section className="field-type organisers">
      <h3>{translate("Organisatoren", "Organisers")}</h3>
      <div role="status">
        {hasFailed && (
          <p className="organisers__warning">
            {translate(
              "Laden lukt nu niet. Probeer het later nog eens.",
              "Loading doesn't work right now. Try again later.",
            )}
          </p>
        )}
        {!organisers && !hasFailed && <p>{translate("Laden…", "Loading…")}</p>}
        {organisers && !organisers.length && (
          <p>{translate("Nog geen organisatoren.", "No organisers yet.")}</p>
        )}
      </div>
      {!!organisers?.length && (
        <ul>
          {organisers.map(({ id, name, email, phone, status }) => {
            // Only managers get the status
            const label =
              status !== "active" &&
              userStatusOptions.find(({ value }) => value === status)?.label;
            return (
              <li key={id}>
                {/* The classes of payload-theme's account menu, so they look the same */}
                <span className="pt-nav__user-avatar" aria-hidden="true">
                  {getInitials(name)}
                </span>
                <div className="pt-nav__user-info">
                  {isManager(user) ? (
                    <a
                      className="pt-nav__user-name"
                      href={`${serverURL}${admin}/collections/users/${id}`}
                    >
                      {name}
                    </a>
                  ) : (
                    <span className="pt-nav__user-name">{name}</span>
                  )}
                  <a className="pt-nav__user-email" href={`mailto:${email}`}>
                    {email}
                  </a>
                  {phone && (
                    <a
                      className="pt-nav__user-email"
                      href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                    >
                      {phone}
                    </a>
                  )}
                  {label && (
                    <span className="pt-nav__user-email">
                      {label[language]}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {canInvite && (
        <InviteForm
          slug="invite-organiser"
          label={translate("Organisator uitnodigen", "Invite organiser")}
          isSecondary
          organiserOf={{ collection, id }}
          onInvited={() => setNumInvited((num) => num + 1)}
        />
      )}
    </section>
  );
}
