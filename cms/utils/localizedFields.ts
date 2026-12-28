import type { ClientField, Field } from "payload";
import { getFieldPaths } from "payload/shared";

// Both the fields on the server and the ones in the admin's browser code fit this
type AnyField = Field | ClientField;

export type LocalizedField<T extends AnyField = AnyField> = {
  field: T & { name: string };
  /** Like closedText, or group.closedText */
  path: string;
  /** The tab it's in, with the path of the field with all tabs */
  tab?: { path: string; index: number };
};

type Parent = {
  indexPath?: string;
  path?: string;
  schemaPath?: string;
  tab?: LocalizedField["tab"];
};

/**
 * All fields with a text per language, also within groups, rows and tabs. Not within arrays, there are
 * none and those would need a check per row.
 */
export function findLocalizedFields<T extends AnyField>(
  fields: T[],
  { indexPath = "", path = "", schemaPath = "", tab }: Parent = {},
): LocalizedField<T>[] {
  const getPaths = (field: unknown, index: number, parent: Parent) =>
    getFieldPaths({
      field: field as Field,
      index,
      parentIndexPath: parent.indexPath ?? "",
      parentPath: parent.path,
      parentSchemaPath: parent.schemaPath ?? "",
    });

  return fields.flatMap((field, index): LocalizedField<T>[] => {
    const paths = getPaths(field, index, { indexPath, path, schemaPath });
    if ("localized" in field && field.localized && "name" in field)
      return [{ field: field as T & { name: string }, path: paths.path, tab }];
    if (field.type === "tabs")
      return field.tabs.flatMap((child, tabIndex) =>
        findLocalizedFields(child.fields as T[], {
          ...getPaths(child, tabIndex, paths),
          tab: { path: paths.path, index: tabIndex },
        }),
      );
    if (
      field.type === "group" ||
      field.type === "row" ||
      field.type === "collapsible"
    )
      return findLocalizedFields(field.fields as T[], { ...paths, tab });
    return [];
  });
}

/** Gets something like group.closedText out of a document. */
export const getByPath = (data: unknown, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>(
      (value, name) => (value as Record<string, unknown> | null)?.[name],
      data ?? undefined,
    );

export const isFilledIn = (value: unknown): boolean =>
  typeof value === "string"
    ? value.trim() !== ""
    : Array.isArray(value)
      ? value.length > 0
      : value !== undefined && value !== null;

/** The languages a text is missing in. None when it's empty in all of them, then there's nothing to translate. */
export function getMissingLocales<T extends string>(
  locales: readonly T[],
  hasText: (locale: T) => boolean,
): T[] {
  const missing = locales.filter((locale) => !hasText(locale));
  return missing.length === locales.length ? [] : missing;
}

/** The id Payload gives the input of a field. */
export const getInputId = (path: string) =>
  `field-${path.replace(/\./g, "__")}`;
