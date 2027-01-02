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
  useWatchForm,
} from "@payloadcms/ui";
import {
  type JSXConvertersFunction,
  RichText,
} from "@payloadcms/richtext-lexical/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { TextsByLocale } from "../fields/translations";
import { focusInput } from "../utils/focusInput";
import {
  findLocalizedFields,
  getByPath,
  getInputId,
  isFilledIn,
  type LocalizedField,
  toIdPath,
} from "../utils/localizedFields";
import { getOutdatedLocale } from "../utils/outdatedTranslation";
import { isRichText } from "../utils/richText";
import { useSaveDraft } from "./useSaveDraft";

const TEXTS = {
  nl: {
    language: { nl: "Nederlands", en: "Engels" },
    missing: {
      nl: "De Nederlandse vertaling ontbreekt.",
      en: "De Engelse vertaling ontbreekt.",
    },
    outdated: {
      nl: "Het Engels is aangepast. Klopt het Nederlands nog?",
      en: "Het Nederlands is aangepast. Klopt het Engels nog?",
    },
    add: { nl: "Nederlands invullen", en: "Engels invullen" },
    change: { nl: "Nederlands aanpassen", en: "Engels aanpassen" },
    incomplete: { nl: "Nederlands ontbreekt", en: "Engels ontbreekt" },
    cafeCount: "Aantal Repair Cafés",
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
    outdated: {
      nl: "The English text was changed. Is the Dutch still right?",
      en: "The Dutch text was changed. Is the English still right?",
    },
    add: { nl: "Add Dutch", en: "Add English" },
    change: { nl: "Change Dutch", en: "Change English" },
    incomplete: { nl: "Dutch is missing", en: "English is missing" },
    cafeCount: "Number of Repair Cafés",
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

/** The language without a text, unless there's none in both. */
function getMissing(
  value: unknown,
  saved: TextsByLocale[string] | undefined,
  { locale, other }: ReturnType<typeof useLocales>,
) {
  const isHere = isFilledIn(value);
  const isThere = isFilledIn(saved?.[other]);
  return isHere === isThere ? undefined : isHere ? other : locale;
}

/**
 * Compares what's filled in now, also when it isn't saved yet, with the saved text in the other language, and
 * both with what's on the website.
 */
function useTranslations(path: string) {
  const locales = useLocales();
  const { locale, other } = locales;
  const { showError, value } = useField<unknown>({ path });
  const saved = useFormFields(
    ([fields]) =>
      (fields.translations?.value as TextsByLocale | undefined)?.[
        toIdPath(path, (rowPath) => fields[`${rowPath}.id`]?.value)
      ],
  );
  const isTranslated = isFilledIn(value) && isFilledIn(saved?.[locale]);
  const getOutdated = (text: unknown) =>
    getOutdatedLocale(
      [locale, other],
      { ...saved, [locale]: text },
      saved?.published,
    );
  const outdated = getOutdated(value);
  return {
    locale,
    other,
    showError,
    outdated,
    missing: getMissing(value, saved, locales),
    // Stays while translating, until that's saved
    source:
      isFilledIn(saved?.[other]) &&
      (!isTranslated || outdated || getOutdated(saved?.[locale]) === locale)
        ? saved?.[other]
        : undefined,
  } as const;
}

/** Opens the document in the other language, at the text with this path if there is one. Saves a draft first. */
function useOpenOther(path?: string) {
  const { id } = useDocumentInfo();
  const saveDraft = useSaveDraft();
  const isModified = useFormModified();
  const isRefused = useFormSubmitted();
  const router = useRouter();
  const { startRouteTransition } = useRouteTransition();
  const { other } = useLocales();

  return async () => {
    const url = `?locale=${other}${path ? `#${getInputId(path)}` : ""}`;
    // After a refused publication Payload no longer knows whether something was changed
    if (isModified || isRefused) {
      if (!id) afterCreating = url;
      if (!(await saveDraft())) {
        afterCreating = undefined;
        return;
      }
      // TranslationFocus continues on the page of a new document
      if (!id) return;
    }
    startRouteTransition(() => router.push(url, { scroll: false }));
  };
}

/** Below a text: whether its translation is missing or probably outdated, and the text in the other language. */
export function TranslationNotice({ path }: { path: string }) {
  const { missing, other, outdated, showError, source } = useTranslations(path);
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
      {outdated && (
        <p className="translation-notice">{texts.outdated[outdated]}</p>
      )}
      {source && (
        <div className="translation-source">
          <strong>{texts.language[other]}</strong>
          <Source lang={other} value={source} />
          <button type="button" onClick={openOther}>
            {texts.change[other]}
          </button>
        </div>
      )}
    </>
  );
}

/** The text in the other language. With its formatting and links, so it's clear which words need those. */
function Source({ lang, value }: { lang: string; value: unknown }) {
  const { config } = useConfig();
  const texts = useTexts();
  if (!isRichText(value)) return <p lang={lang}>{String(value)}</p>;

  const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
    ...defaultConverters,
    link: ({ node, nodesToJSX }) => {
      const { doc, url } = node.fields;
      const id = typeof doc?.value === "object" ? doc.value.id : doc?.value;
      const href = doc
        ? `${config.routes.admin}/collections/${doc.relationTo}/${id}`
        : url;
      return (
        <a href={href} target="_blank" rel="noopener">
          {nodesToJSX({ nodes: node.children })}
        </a>
      );
    },
    inlineBlocks: {
      cafeCount: () => (
        <span className="translation-source__inline-block">
          {texts.cafeCount}
        </span>
      ),
    },
  });
  return (
    <div lang={lang}>
      <RichText data={value} converters={converters} disableContainer />
    </div>
  );
}

/**
 * In the header of a block or a row in a list, since what's below it can be closed: whether there's a text
 * in it without a translation.
 */
export function MissingTranslation({ path }: { path: string }) {
  const { getEntityConfig } = useConfig();
  const { collectionSlug } = useDocumentInfo();
  const { getData } = useWatchForm();
  const locales = useLocales();
  const texts = useTexts();
  const collection = collectionSlug && getEntityConfig({ collectionSlug });
  if (!collection) return null;

  const data = getData();
  const translations = data.translations as TextsByLocale | undefined;
  const missing = findLocalizedFields(collection.fields, data)
    .filter((text) => text.path.startsWith(`${path}.`))
    .map((text) =>
      getMissing(
        getByPath(data, text.path),
        translations?.[text.idPath],
        locales,
      ),
    )
    .find(Boolean);
  if (!missing) return null;
  return (
    <span className="translation-missing">{texts.incomplete[missing]}</span>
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
  const { getData } = useForm();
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
    if (!hash || !collection) return;
    // With the data, for the ones within lists and blocks
    const linked = findLocalizedFields(collection.fields, getData()).find(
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
      if (focusInput(path)) destination.current = undefined;
      else if (performance.now() - start < 10_000)
        frame = requestAnimationFrame(focus);
    };
    focus();
    return () => cancelAnimationFrame(frame);
  });

  return null;
}
