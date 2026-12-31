import { getTranslation } from "@payloadcms/translations";
import {
  type FieldHook,
  getLatestCollectionVersion,
  getLatestGlobalVersion,
  type JSONField,
  type LabelFunction,
  type PayloadRequest,
  type SanitizedCollectionConfig,
  type SanitizedGlobalConfig,
  type StaticLabel,
  ValidationError,
  type ValidationFieldError,
} from "payload";
import { adminField, editorField, editorOrOwnField } from "../access";
import { isSubmitting } from "../hooks/approval";
import type { CollectionWithPages } from "../pagePaths";
import {
  findLocalizedFields,
  getByIdPath,
  getByPath,
  getMissingLocales,
  isFilledIn,
} from "../utils/localizedFields";

type Translated = CollectionWithPages | "menu";

const canReadIn = (slug: Translated) => {
  if (slug === "menu") return adminField;
  return slug === "pages" ? editorField : editorOrOwnField(slug);
};

/** What the field is in. Hooks get one of these, and null for the other. */
type Entity = {
  collection: SanitizedCollectionConfig | null;
  global: SanitizedGlobalConfig | null;
};

type Texts = Record<string, unknown> | undefined;

/**
 * The saved texts in all languages, by the path of their field. For a text within a list or block that's the
 * one with ids, since its position in the form can be another one than what's saved.
 */
export type TextsByLocale = Record<string, Record<string, unknown>>;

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
async function findWithLocales(
  { collection, global }: Entity,
  id: number | string | undefined,
  req: PayloadRequest,
  published = false,
) {
  if (global) {
    const latest = await getLatestGlobalVersion({
      slug: global.slug,
      config: global,
      locale: "all",
      payload: req.payload,
      published,
      req,
      where: {},
    });
    return latest.global;
  }
  // A new document isn't saved in any language yet
  if (!collection || !id) return;
  return getLatestCollectionVersion({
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
}

/**
 * Refuses to publish a text that's only there in one language, or to submit it for approval. Payload itself only validates the
 * language that's being edited. This is a hook of a field, since only those get the other languages,
 * also when an older version is restored.
 */
const requireTranslations: FieldHook = async ({
  collection,
  data,
  global,
  originalDoc,
  req,
  siblingDocWithLocales,
}) => {
  const entity = collection ?? global;
  if (!entity) return;
  const isPublishing = (data?._status ?? originalDoc?._status) === "published";
  if (!isPublishing && !isSubmitting(req)) return;

  // "Publish in Dutch" leaves the other language on the website as it is, instead of using the draft
  const onlyOneLocale = !!req.query?.publishSpecificLocale;
  const saved = !onlyOneLocale
    ? siblingDocWithLocales
    : await findWithLocales({ collection, global }, originalDoc?.id, req, true);

  const { language } = req.i18n;
  const errors = findLocalizedFields(entity.fields, data).flatMap(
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
      { [collection ? "collection" : "global"]: entity.slug, errors, req },
      req.t,
    );
};

const findTexts: FieldHook = async ({
  collection,
  data,
  findMany,
  global,
  req,
}): Promise<TextsByLocale | undefined> => {
  // Only for the page of a document. The document itself just has the current language.
  const entity = collection ?? global;
  // There's only one of a global, so that has no id until it's published
  if (!entity || (collection && !data?.id) || findMany) return;
  const canRead = canReadIn(entity.slug as Translated);
  if (!(await canRead({ id: data?.id, req }))) return;

  const saved = await findWithLocales({ collection, global }, data?.id, req);
  return Object.fromEntries(
    findLocalizedFields(entity.fields, saved).map(({ path, idPath }) => [
      idPath,
      (getByPath(saved, path) ?? {}) as TextsByLocale[string],
    ]),
  );
};

/**
 * Requires translations when publishing or submitting, and has the texts in all languages for the notices of
 * localizedTextarea and the like. Not stored. The form shows a link to the other language instead.
 */
export const translations = (slug: Translated): JSONField => ({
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
  access: { read: canReadIn(slug) },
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
