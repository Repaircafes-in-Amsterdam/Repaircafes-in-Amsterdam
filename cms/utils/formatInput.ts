// Turns what people type into how it's stored. Also used in the browser, see FormattedInputs.

const TIME = /^\s*(\d{1,2})(?:\s*[:.,hu]?\s*(\d{2}))?\s*(?:uur|u|h)?\s*$/i;

/** 9:30, 9.30, 9u30 and 930 become 09:30, and 9 becomes 09:00. Undefined when it isn't a time. */
export function toTime(value: string): string | undefined {
  const [, hours, minutes = "00"] = value.match(TIME) ?? [];
  if (!hours || Number(hours) > 23 || Number(minutes) > 59) return;
  return `${hours.padStart(2, "0")}:${minutes}`;
}

/** Leaves anything that isn't a time as it is. */
export const formatTime = <T>(value: T): T | string =>
  (typeof value === "string" && toTime(value)) || value;

const POSTCODE = /^\s*(\d{4})\s*([a-z]{2})\s*$/i;

export const isPostcode = (value: string): boolean => POSTCODE.test(value);

/** 1012ab becomes 1012 AB. Leaves anything else as it is. */
export const formatPostcode = <T>(value: T): T | string => {
  const match = typeof value === "string" && value.match(POSTCODE);
  return match ? `${match[1]} ${match[2].toUpperCase()}` : value;
};

export const isWebLink = (value: string): boolean => {
  // Not only URL.parse: that also accepts things like javascript: and spaces between two links
  if (!/^https?:\/\/\S+\s*$/.test(value)) return false;
  // A domain has a dot, so not https://instagram
  return /[^.]\.[^.]+$/.test(URL.parse(value)?.hostname ?? "");
};

/** naam.nl becomes https://naam.nl. Leaves anything that isn't a link then as it is, like an email address. */
export const formatLink = <T>(value: T): T | string => {
  if (typeof value !== "string") return value;
  const link = value.trim();
  // No colon or @ before the first slash, so nothing that already starts with http: or is an email address
  const isWithoutStart = /^[^/:@]+\.[^/:@]+(\/|$)/.test(link);
  return isWithoutStart && isWebLink(`https://${link}`)
    ? `https://${link}`
    : value;
};
