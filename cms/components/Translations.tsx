"use client";

import {
  FieldError,
  useConfig,
  useDocumentInfo,
  useField,
  useForm,
  useFormFields,
  useFormModified,
  useFormSubmitted,
  useLocale,
  useRouteTransition,
  useTabsField,
  useTranslation,
} from "@payloadcms/ui";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { TextsByLocale } from "../fields/translations";
import { focusInput } from "../utils/focusInput";
import {
  findLocalizedFields,
  getInputId,
  isFilledIn,
  type LocalizedField,
} from "../utils/localizedFields";

const TEXTS = {
  nl: {
    language: { nl: "Nederlands", en: "Engels" },
    missing: {
      nl: "De Nederlandse vertaling ontbreekt.",
      en: "De Engelse vertaling ontbreekt.",
    },
    add: { nl: "Nederlands invullen", en: "Engels invullen" },
    change: { nl: "Nederlands aanpassen", en: "Engels aanpassen" },
    editVersion: {
      nl: "Bewerk de Nederlandse versie",
      en: "Bewerk de Engelse versie",
    },
  },
  en: {
    language: { nl: "Dutch", en: "English" },
    missing: {
      nl: "The Dutch translation is missing.",
      en: "The English translation is missing.",
    },
    add: { nl: "Add Dutch", en: "Add English" },
    change: { nl: "Change Dutch", en: "Change English" },
    editVersion: {
      nl: "Edit the Dutch version",
      en: "Edit the English version",
    },
  },
};

/**
 * Where to go once a new document is saved. Payload opens the page of the new document itself, and only
 * there its id is known. A variable is enough, since that doesn't reload the page.
 */
let afterCreating: string | undefined;

/** The language that's being edited, and the other one. */
function useLocales() {
  const locale = useLocale().code === "en" ? "en" : "nl";
  const other = locale === "en" ? "nl" : "en";
  return { locale, other } as const;
}

function useTexts() {
  const { i18n } = useTranslation();
  return TEXTS[i18n.language === "nl" ? "nl" : "en"];
}

/** Compares what's filled in now, also when it isn't saved yet, with the saved text in the other language. */
function useTranslations(path: string) {
  const { locale, other } = useLocales();
  const { showError, value } = useField<string>({ path });
  const saved = useFormFields(
    ([fields]) =>
      (fields.translations?.value as TextsByLocale | undefined)?.[path],
  );
  const isHere = isFilledIn(value);
  const isThere = isFilledIn(saved?.[other]);
  return {
    locale,
    other,
    showError,
    /** The language without a text, unless there's none in both */
    missing: isHere === isThere ? undefined : isHere ? other : locale,
    // Stays while translating, until that's saved
    source:
      isThere && !(isHere && isFilledIn(saved?.[locale]))
        ? String(saved?.[other])
        : undefined,
  } as const;
}

/** Opens the document in the other language, at the text with this path if there is one. Saves a draft first. */
function useOpenOther(path?: string) {
  const { config } = useConfig();
  const { collectionSlug, id } = useDocumentInfo();
  const { submit } = useForm();
  const isModified = useFormModified();
  const isRefused = useFormSubmitted();
  const router = useRouter();
  const { startRouteTransition } = useRouteTransition();
  const { locale, other } = useLocales();

  return async () => {
    const url = `?locale=${other}${path ? `#${getInputId(path)}` : ""}`;
    // After a refused publication Payload no longer knows whether something was changed
    if (isModified || isRefused) {
      const params = new URLSearchParams({
        locale,
        depth: "0",
        "fallback-locale": "null",
        draft: "true",
      });
      // Like Payload's own button to save a draft
      if (!id) afterCreating = url;
      const result = await submit({
        action: `${config.serverURL}${config.routes.api}/${collectionSlug}${id ? `/${id}` : ""}?${params}`,
        method: id ? "PATCH" : "POST",
        overrides: { _status: "draft" },
        skipValidation: true,
      });
      // There's no result when it's refused, but there is one for an unexpected answer, like of a proxy.
      // Payload shows what went wrong.
      if (!result?.res.ok) {
        afterCreating = undefined;
        return;
      }
      // TranslationFocus continues on the page of a new document
      if (!id) return;
    }
    startRouteTransition(() => router.push(url, { scroll: false }));
  };
}

/** Below a text: whether its translation is missing, and the text to translate. */
export function TranslationNotice({ path }: { path: string }) {
  const { missing, other, showError, source } = useTranslations(path);
  const openOther = useOpenOther(path);
  const texts = useTexts();

  return (
    <>
      {missing && (
        <p className="translation-notice" data-error={showError || undefined}>
          {texts.missing[missing]}{" "}
          {missing === other && (
            <button type="button" onClick={openOther}>
              {texts.add[other]}
            </button>
          )}
        </p>
      )}
      {source && (
        <div className="translation-source">
          <strong>{texts.language[other]}</strong>
          <p lang={other}>{source}</p>
          <button type="button" onClick={openOther}>
            {texts.change[other]}
          </button>
        </div>
      )}
    </>
  );
}

/** The error of a text, unless the notice below it already says the same. */
export function TranslationError({ path }: { path: string }) {
  const { missing, showError } = useTranslations(path);
  return missing ? null : <FieldError path={path} showError={showError} />;
}

// Drawn here, since Windows has no flags in its emoji
const FLAGS = {
  nl: (
    <>
      <path fill="#fff" d="M0 0h24v18H0z" />
      <path fill="#ae1c28" d="M0 0h24v6H0z" />
      <path fill="#21468b" d="M0 12h24v6H0z" />
    </>
  ),
  en: (
    <>
      <path fill="#012169" d="M0 0h24v18H0z" />
      <path stroke="#fff" strokeWidth="3.6" d="m0 0 24 18M24 0 0 18" />
      <path stroke="#c8102e" strokeWidth="1.4" d="m0 0 24 18M24 0 0 18" />
      <path stroke="#fff" strokeWidth="6" d="M12 0v18M0 9h24" />
      <path stroke="#c8102e" strokeWidth="3.6" d="M12 0v18M0 9h24" />
    </>
  ),
};

/** In the sidebar: a link to the other language. */
export function TranslationLink() {
  const { other } = useLocales();
  const openOther = useOpenOther();
  const texts = useTexts();

  return (
    <div className="field-type translation-link">
      <TranslationFocus />
      <button type="button" onClick={openOther}>
        <svg aria-hidden="true" viewBox="0 0 24 18">
          {FLAGS[other]}
        </svg>
        {texts.editVersion[other]}
      </button>
    </div>
  );
}

/**
 * Shows nothing, but goes to the text in the hash of the URL, like #field-closedText. Not part of the
 * notice, since that isn't there when another tab is open.
 */
function TranslationFocus() {
  const { getEntityConfig } = useConfig();
  const { collectionSlug, id } = useDocumentInfo();
  const router = useRouter();
  const { startRouteTransition } = useRouteTransition();
  const collection = collectionSlug && getEntityConfig({ collectionSlug });
  const localizedFields = collection
    ? findLocalizedFields(collection.fields)
    : [];
  // There's one field with tabs
  const tabsPath = localizedFields.find(({ tab }) => tab)?.tab?.path ?? "";
  const { activeTab, setActiveTab } = useTabsField({ path: tabsPath });
  const { disabled } = useField({ path: localizedFields[0]?.path });
  const destination = useRef<LocalizedField>(undefined);

  // Payload builds the whole form again for another language, so only look once: otherwise the previous
  // form could already react to it.
  useEffect(() => {
    if (id && afterCreating) {
      const url = afterCreating;
      afterCreating = undefined;
      startRouteTransition(() => router.push(url, { scroll: false }));
      return;
    }
    const { hash, pathname, search } = window.location;
    const linked = localizedFields.find(
      ({ path }) => hash === `#${getInputId(path)}`,
    );
    if (!linked) return;
    // Otherwise reloading the page would go there again
    window.history.replaceState(null, "", pathname + search);
    destination.current = linked;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only for a new form
  }, []);

  // Not in one go: the field is only there once its tab is open, and a new form first goes back to the
  // tab that was open before
  useEffect(() => {
    // Fields can't get the focus while the form is loading
    if (!destination.current || disabled) return;
    const { path, tab } = destination.current;
    if (tab && tab.index !== (activeTab ?? 0)) return setActiveTab(tab.index);

    // A collapsible block only appears once Payload knows whether it was open, and fields in a closed
    // one can't get the focus. Neither renders this again, so keep trying for a while.
    const start = performance.now();
    let frame: number;
    const focus = () => {
      if (focusInput(getInputId(path))) destination.current = undefined;
      else if (performance.now() - start < 5000)
        frame = requestAnimationFrame(focus);
    };
    focus();
    return () => cancelAnimationFrame(frame);
  });

  return null;
}
