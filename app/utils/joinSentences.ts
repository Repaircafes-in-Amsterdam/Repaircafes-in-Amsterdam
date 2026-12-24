/** Joins texts into one sentence, so only the first one keeps its capital. */
export default function joinSentences(texts: string[], locale: string) {
  const parts = texts.map((text, index) =>
    index === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1),
  );
  return new Intl.ListFormat(locale).format(parts);
}
