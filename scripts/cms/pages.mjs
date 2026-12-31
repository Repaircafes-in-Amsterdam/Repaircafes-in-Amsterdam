// Makes the content of a page readable: its texts as Markdown, and only the blocks and questions that change.
import { isDeepStrictEqual } from "node:util";
import { fromMarkdown, isRichText, toMarkdown } from "./richText.mjs";

const isObject = (value) =>
  !!value && typeof value === "object" && !Array.isArray(value);

const isMarkdown = (value) =>
  isObject(value) && isDeepStrictEqual(Object.keys(value), ["markdown"]);

const isRows = (value) => Array.isArray(value) && value.every(isObject);

const isEmpty = (value) =>
  value === undefined || value === null || value === "";

const findRow = (rows, id) =>
  isEmpty(id) ? undefined : rows?.find((row) => row.id === id);

const mapValues = (object, change) =>
  Object.fromEntries(
    Object.entries(object).map(([name, value]) => [name, change(value, name)]),
  );

/** Every rich text as { markdown }, unless it has something Markdown can't show. */
export function toReadable(value) {
  if (Array.isArray(value)) return value.map(toReadable);
  if (!isObject(value)) return value;
  if (!isRichText(value)) return mapValues(value, toReadable);
  const markdown = toMarkdown(value);
  return markdown === undefined ? value : { markdown };
}

/** The opposite. A text that's still the same stays exactly like it's saved now. */
export function fromReadable(value, current) {
  if (isMarkdown(value)) {
    const isSame =
      isRichText(current) && toMarkdown(current) === value.markdown;
    return isSame ? current : fromMarkdown(value.markdown);
  }
  if (isRows(value))
    return value.map((row) =>
      fromReadable(
        row,
        Array.isArray(current) ? findRow(current, row.id) : undefined,
      ),
    );
  if (!isObject(value) || isRichText(value)) return value;
  return mapValues(value, (item, name) => fromReadable(item, current?.[name]));
}

const indent = (text) => text.replace(/^(?=.)/gm, "    ");

const showValue = (value) => {
  if (isEmpty(value)) return "(nothing)";
  const readable = toReadable(value);
  if (isMarkdown(readable)) return readable.markdown || "(nothing)";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
};

/** Only the lines from the first to the last one that changes */
function showChange(old, value) {
  let before = showValue(old);
  let after = showValue(value);
  // A difference that isn't visible in the text itself
  if (before === after)
    [before, after] = [old, value].map((item) => JSON.stringify(item, null, 2));
  const lines = [before.split("\n"), after.split("\n")];
  const shortest = Math.min(lines[0].length, lines[1].length);
  let start = 0;
  while (start < shortest && lines[0][start] === lines[1][start]) start++;
  let end = 0;
  while (
    end < shortest - start &&
    lines[0].at(-1 - end) === lines[1].at(-1 - end)
  )
    end++;
  const [oldText, newText] = lines.map((all) =>
    [
      ...(start ? ["(…)"] : []),
      ...all.slice(start, all.length - end),
      ...(end ? ["(…)"] : []),
    ].join("\n"),
  );
  return `  old:\n${indent(oldText)}\n  new:\n${indent(newText)}`;
}

const getName = ({ blockType, question, title, heading }) =>
  [blockType, question ?? title ?? heading].filter(Boolean).join(": ");

/** Like content.4 (faq).items.10 (Kosten?), counted from 1 like in the admin */
const getPath = (path, row, index) => {
  const name = getName(row);
  return `${path}.${index + 1}${name && ` (${name})`}`;
};

/** Everything that's in a row that's added or removed */
const showRow = (row, path) =>
  Object.entries(row)
    .filter(
      ([name, value]) => !["id", "blockType"].includes(name) && !isEmpty(value),
    )
    .flatMap(([name, value]) =>
      isRows(value)
        ? value.flatMap((item, index) =>
            showRow(item, `${path}${name}.${index + 1}.`),
          )
        : [`  ${path}${name}:\n${indent(showValue(value))}`],
    );

function describeRow(row, old, path) {
  const names = new Set([...Object.keys(old), ...Object.keys(row)]);
  return [...names].flatMap((name) => {
    const [before, after] = [old[name], row[name]];
    const fieldPath = `${path}.${name}`;
    if (isDeepStrictEqual(before, after) || (isEmpty(before) && isEmpty(after)))
      return [];
    // Payload would keep it, without saying so
    if (after === undefined)
      throw new Error(
        `Left out: ${fieldPath}. Start with everything that get shows`,
      );
    if (isRows(after) && (isRows(before) || isEmpty(before)))
      return describeRows(after, before ?? [], fieldPath);
    return [`${fieldPath}\n${showChange(before, after)}`];
  });
}

/**
 * What changes in a list of blocks or questions, one text for every change. They're the same ones when they
 * have the same id, that's also how Payload finds their texts in the other language.
 */
export function describeRows(rows, oldRows, path) {
  const ids = rows.map(({ id }) => id).filter((id) => !isEmpty(id));
  const twice = ids.find((id, index) => ids.indexOf(id) !== index);
  if (twice) throw new Error(`${path} has the id ${twice} twice`);

  const stays = (row) => findRow(oldRows, row.id);
  const kept = oldRows.filter(({ id }) => findRow(rows, id));
  const isMoved = !isDeepStrictEqual(
    rows.filter(stays).map(({ id }) => id),
    kept.map(({ id }) => id),
  );
  const showOrder = (list) =>
    list.map((row, index) => `${index + 1}. ${getName(row) || row.id}`);

  return [
    ...oldRows.flatMap((row, index) =>
      kept.includes(row)
        ? []
        : [
            [
              `${getPath(path, row, index)}: removed, in both languages`,
              ...showRow(row, ""),
            ].join("\n"),
          ],
    ),
    ...(isMoved
      ? [
          `${path}: other order, in both languages\n  old:\n${indent(showOrder(oldRows).join("\n"))}\n  new:\n${indent(showOrder(rows).join("\n"))}`,
        ]
      : []),
    ...rows.flatMap((row, index) => {
      const old = stays(row);
      const rowPath = getPath(path, row, index);
      return old
        ? describeRow(row, old, rowPath)
        : [
            [`${rowPath}: new, in both languages`, ...showRow(row, "")].join(
              "\n",
            ),
          ];
    }),
  ];
}
