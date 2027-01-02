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
import { editorField, editorOrOwnField } from "../access";
import { isSubmitting } from "../hooks/approval";
import type { CollectionWithPages } from "../pagePaths";
import {
  findLocalizedFields,
  getByIdPath,
  getByPath,
  getMissingLocales,
  isFilledIn,
} from "../utils/localizedFields";

const canReadIn = (collection: CollectionWithPages) =>
  collection === "pages" ? editorField : editorOrOwnField(collection);

type Texts = Record<string, unknown> | undefined;

/**
 * The saved texts in all languages, by the path of their field. For a text within a list or block that's the
 * one with ids, since its position in the form can be another one than what's saved.
 */
export type TextsByLocale = Record<
  string,
  Record<string, unknown> & {
    /** What's on the website, if it's there. To see which translations are outdated. */
    published?: Record<string, unknown>;
  }
>;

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
  const errors = findLocalizedFields(collection.fields, data).flatMap(
    ({ field, path, idPath, rows }): ValidationFieldError[] => {
      const value = getByPath(data, path);
      const texts: Texts =
        req.locale === "all"
          ? (value as Texts)
          : {
              ...(getByIdPath(saved, idPath) as Texts),
              [req.locale ?? "nl"]: value,
            };
      const missing = getMissingLocales(getLocales(req), (locale) =>
        isFilledIn(texts?.[locale]),
      );
      const label =
        "label" in field && field.label
          ? getTranslation(field.label as LabelFunction | StaticLabel, req.i18n)
          : field.name;
      // Like "Veelgestelde vragen 4 → Vraag 2 → "
      const position = rows
        .map(
          ({ label, index }) =>
            `${label ? getTranslation(label, req.i18n) : ""} ${index + 1} → `,
        )
        .join("");
      return missing.map((locale) => {
        const message = MISSING[locale][language === "nl" ? "nl" : "en"];
        return { label: `${position}${label} → ${message}`, message, path };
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
  const canRead = canReadIn(collection.slug as CollectionWithPages);
  if (!(await canRead({ id: data.id, req }))) return;

  const saved = await findWithLocales(collection, data.id, req);
  // What's not in the versions is what's on the website
  const current = await req.payload.db.findOne<{
    id: number;
    _status?: string;
  }>({
    collection: collection.slug,
    locale: "all",
    req,
    where: { id: { equals: data.id } },
  });
  const website = current?._status === "published" ? current : undefined;

  return Object.fromEntries(
    findLocalizedFields(collection.fields, saved).map(({ path, idPath }) => {
      const published = getByIdPath(website, idPath) as Texts;
      return [
        idPath,
        {
          ...(getByPath(saved, path) as Texts),
          ...(published && { published }),
        },
      ];
    }),
  );
};

/**
 * Requires translations when publishing or submitting, and has the texts in all languages, also the ones on
 * the website, for the notices of localizedTextarea and the like. Not stored. The form shows a link to the other language instead.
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
        // A string, or the value of a rich text
        additionalProperties: true,
      },
    }),
  ],
  label: { nl: "Vertalingen", en: "Translations" },
  access: { read: canReadIn(collection) },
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
