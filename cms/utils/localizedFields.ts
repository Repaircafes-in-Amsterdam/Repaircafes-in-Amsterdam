import type {
  ArrayField,
  Block,
  ClientField,
  Field,
  LabelFunction,
  StaticLabel,
} from "payload";
import { getFieldPaths } from "payload/shared";
import { getRichTextWords, isRichText } from "./richText";

// Both the fields on the server and the ones in the admin's browser code fit this
type AnyField = Field | ClientField;

type Label = LabelFunction | StaticLabel;

export type LocalizedField<T extends AnyField = AnyField> = {
  field: T & { name: string };
  /** Like closedText, group.closedText, or content.0.text within the first block */
  path: string;
  /** Like path, but with the ids of rows: content.<id>.text. Stays the same when they're moved. */
  idPath: string;
  /** The rows it's in, from the outside in */
  rows: { label?: Label; index: number }[];
  /** The tab it's in, with the path of the field with all tabs */
  tab?: { path: string; index: number };
};

type Parent = {
  indexPath?: string;
  path?: string;
  schemaPath?: string;
  idPath?: string;
  rows?: LocalizedField["rows"];
  tab?: LocalizedField["tab"];
};

type Row = { id?: string; blockType?: string };

/**
 * All fields with a text per language, also within groups, rows and tabs. The ones within lists and blocks
 * are only found with the data of the document, since every row has its own.
 */
export function findLocalizedFields<T extends AnyField>(
  fields: T[],
  data?: unknown,
  parent: Parent = {},
): LocalizedField<T>[] {
  const getPaths = (field: unknown, index: number, parent: Parent) =>
    getFieldPaths({
      field: field as Field,
      index,
      parentIndexPath: parent.indexPath ?? "",
      parentPath: parent.path,
      parentSchemaPath: parent.schemaPath ?? "",
    });
  const { rows = [], tab } = parent;

  return fields.flatMap((field, index): LocalizedField<T>[] => {
    const paths = getPaths(field, index, parent);
    const idPath =
      "name" in field && field.name
        ? [parent.idPath, field.name].filter(Boolean).join(".")
        : parent.idPath;
    const inside = { ...paths, idPath, rows, tab };

    if ("localized" in field && field.localized && "name" in field)
      return [
        {
          field: field as T & { name: string },
          path: paths.path,
          idPath: idPath!,
          rows,
          tab,
        },
      ];
    if (field.type === "tabs")
      return field.tabs.flatMap((child, tabIndex) =>
        findLocalizedFields(child.fields as T[], data, {
          ...getPaths(child, tabIndex, paths),
          idPath:
            "name" in child && child.name
              ? [idPath, child.name].filter(Boolean).join(".")
              : idPath,
          rows,
          tab: { path: paths.path, index: tabIndex },
        }),
      );
    if (
      field.type === "group" ||
      field.type === "row" ||
      field.type === "collapsible"
    )
      return findLocalizedFields(field.fields as T[], data, inside);

    if (field.type === "array" || field.type === "blocks") {
      const value = getByPath(data, paths.path);
      if (!Array.isArray(value)) return [];
      return (value as Row[]).flatMap((row, rowIndex) => {
        const type: Pick<ArrayField, "fields" | "labels"> | undefined =
          field.type === "array"
            ? (field as ArrayField)
            : (field.blocks as Block[]).find(
                ({ slug }) => slug === row.blockType,
              );
        if (!type) return [];
        return findLocalizedFields(type.fields as T[], data, {
          path: `${paths.path}.${rowIndex}`,
          schemaPath: paths.schemaPath,
          // A row without an id is new, so it isn't saved in another language either
          idPath: `${idPath}.${row.id ?? `new-${rowIndex}`}`,
          rows: [...rows, { label: type.labels?.singular, index: rowIndex }],
          tab,
        });
      });
    }
    return [];
  });
}

/** Gets something like group.closedText out of a document. Rows are found by their position. */
export const getByPath = (data: unknown, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>(
      (value, name) => (value as Record<string, unknown> | null)?.[name],
      data ?? undefined,
    );

/** The same for an idPath, so rows are found by their id. That can be a number too. */
export const getByIdPath = (data: unknown, idPath: string): unknown =>
  idPath
    .split(".")
    .reduce<unknown>(
      (value, name) =>
        Array.isArray(value)
          ? value.find((row: Row) => row?.id === name)
          : (value as Record<string, unknown> | null)?.[name],
      data ?? undefined,
    );

/** Turns a path with the indexes of rows into one with their ids, see LocalizedField. */
export const toIdPath = (
  path: string,
  getId: (rowPath: string) => unknown,
): string => {
  const names = path.split(".");
  return names
    .map((name, index) =>
      /^\d+$/.test(name)
        ? (getId(names.slice(0, index + 1).join(".")) ?? `new-${name}`)
        : name,
    )
    .join(".");
};

export const isFilledIn = (value: unknown): boolean =>
  typeof value === "string"
    ? value.trim() !== ""
    : Array.isArray(value)
      ? value.length > 0
      : isRichText(value)
        ? getRichTextWords(value) !== ""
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
