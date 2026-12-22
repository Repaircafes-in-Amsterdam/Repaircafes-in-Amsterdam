// Creating a formatter is slow compared to using it, so there is one per locale.
const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(locale: string) {
  let formatter = formatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    formatters.set(locale, formatter);
  }
  return formatter;
}

export default function getDateString(
  date: Temporal.PlainDate,
  locale: string,
) {
  const string = getFormatter(locale).format(date);
  return string[0].toUpperCase() + string.slice(1);
}
