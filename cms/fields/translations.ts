import { getTranslation } from "@payloadcms/translations";
import {
  type FieldHook,
  getLatestCollectionVersion,
  type JSONField,
  type LabelFunction,
  type PayloadRequest,
  type SanitizedCollectionConfig,
  type StaticLabel,
  ValidationError,
  type ValidationFieldError,
} from "payload";
import { editorOrOwnField } from "../access";
import { isSubmitting } from "../hooks/approval";
import type { CollectionWithPages } from "../pagePaths";
import {
  findLocalizedFields,
  getByPath,
  getMissingLocales,
  isFilledIn,
} from "../utils/localizedFields";

type Texts = Record<string, unknown> | undefined;

/** The saved texts in all languages, by the path of their field. */
export type TextsByLocale = Record<string, Record<string, string | null>>;

const MISSING: Record<string, { nl: string; en: string }> = {
  nl: {
    nl: "Nederlandse vertaling ontbreekt",
    en: "Dutch translation is missing",
  },
  en: {
    nl: "Engelse vertaling ontbreekt",
    en: "English translation is missing",
  },
};

const getLocales = (req: PayloadRequest): string[] => {
  const { localization } = req.payload.config;
  return localization ? localization.localeCodes : [];
};

/** The document with the texts in all languages, by default the latest draft. */
const findWithLocales = (
  collection: SanitizedCollectionConfig,
  id: number | string,
  req: PayloadRequest,
  published = false,
) =>
  getLatestCollectionVersion({
    id,
    config: collection,
    payload: req.payload,
    published,
    query: {
      collection: collection.slug,
      locale: "all",
      req,
      where: { id: { equals: id } },
    },
    req,
  });

/**
 * Refuses to publish a text that's only there in one language, or to submit it for approval. Payload itself only validates the
 * language that's being edited. This is a hook of a field, since only those get the other languages,
 * also when an older version is restored.
 */
const requireTranslations: FieldHook = async ({
  collection,
  data,
  originalDoc,
  req,
  siblingDocWithLocales,
}) => {
  if (!collection) return;
  const isPublishing = (data?._status ?? originalDoc?._status) === "published";
  if (!isPublishing && !isSubmitting(req)) return;

  // "Publish in Dutch" leaves the other language on the website as it is, instead of using the draft
  const onlyOneLocale = !!req.query?.publishSpecificLocale;
  const saved = !onlyOneLocale
    ? siblingDocWithLocales
    : originalDoc?.id
      ? await findWithLocales(collection, originalDoc.id, req, true)
      : undefined;

  const { language } = req.i18n;
  const errors = findLocalizedFields(collection.fields).flatMap(
    ({ field, path }): ValidationFieldError[] => {
      const value = getByPath(data, path);
      const texts: Texts =
        req.locale === "all"
          ? (value as Texts)
          : {
              ...(getByPath(saved, path) as Texts),
              [req.locale ?? "nl"]: value,
            };
      const missing = getMissingLocales(getLocales(req), (locale) =>
        isFilledIn(texts?.[locale]),
      );
      const label =
        "label" in field && field.label
          ? getTranslation(field.label as LabelFunction | StaticLabel, req.i18n)
          : field.name;
      return missing.map((locale) => {
        const message = MISSING[locale][language === "nl" ? "nl" : "en"];
        return { label: `${label} → ${message}`, message, path };
      });
    },
  );
  if (errors.length)
    throw new ValidationError(
      { collection: collection.slug, errors, req },
      req.t,
    );
};

const findTexts: FieldHook = async ({
  collection,
  data,
  findMany,
  req,
}): Promise<TextsByLocale | undefined> => {
  // Only for the page of a document. The document itself just has the current language.
  if (!collection || !data?.id || findMany) return;
  const canRead = editorOrOwnField(collection.slug as CollectionWithPages);
  if (!(await canRead({ id: data.id, req }))) return;

  const saved = await findWithLocales(collection, data.id, req);
  return Object.fromEntries(
    findLocalizedFields(collection.fields).map(({ path }) => [
      path,
      (getByPath(saved, path) ?? {}) as TextsByLocale[string],
    ]),
  );
};

/**
 * Requires translations when publishing or submitting, and has the texts in all languages for the notices of
 * localizedTextarea. Not stored. The form shows a link to the other language instead.
 */
export const translations = (collection: CollectionWithPages): JSONField => ({
  name: "translations",
  type: "json",
  virtual: true,
  typescriptSchema: [
    () => ({
      type: "object",
      additionalProperties: {
        type: "object",
        additionalProperties: { type: ["string", "null"] },
      },
    }),
  ],
  label: { nl: "Vertalingen", en: "Translations" },
  access: { read: editorOrOwnField(collection) },
  admin: {
    position: "sidebar",
    readOnly: true,
    disableBulkEdit: true,
    disableListColumn: true,
    disableListFilter: true,
    components: { Field: "/cms/components/Translations#TranslationLink" },
  },
  hooks: { beforeChange: [requireTranslations], afterRead: [findTexts] },
});
