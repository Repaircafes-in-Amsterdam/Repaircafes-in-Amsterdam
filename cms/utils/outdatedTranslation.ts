import { isFilledIn } from "./localizedFields";
import { getRichTextLinks, getRichTextWords, isRichText } from "./richText";

type Texts = Record<string, unknown> | undefined;

/** What has to be the same in a translation. So not the formatting, which the editor can also change by itself. */
const getEssence = (value: unknown): string =>
  (isRichText(value)
    ? [getRichTextWords(value), ...getRichTextLinks(value)].join("\n")
    : String(value ?? "")
  )
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * The language of which the text probably has to change too: it's still the same as on the website, while the
 * text in the other language isn't. None when a text is missing, then there's another notice.
 */
export function getOutdatedLocale<T extends string>(
  [first, second]: readonly [T, T],
  texts: Texts,
  published: Texts,
): T | undefined {
  const isComplete = [texts, published].every(
    (texts) => isFilledIn(texts?.[first]) && isFilledIn(texts?.[second]),
  );
  if (!isComplete) return;
  const isChanged = (locale: T) =>
    getEssence(texts?.[locale]) !== getEssence(published?.[locale]);
  if (isChanged(first) === isChanged(second)) return;
  return isChanged(first) ? second : first;
}
