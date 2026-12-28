import type { TextFieldSingleValidation } from "payload";
import { getOrgSlug } from "../lookup/repairCafeOrg";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const isEmpty = (value: unknown): value is null | undefined | "" => !value;

const message = (language: string, nl: string, en: string) =>
  language === "nl" ? nl : en;

export const isTime = (value: string): boolean => TIME.test(value);

export const time: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    isTime(value) ||
    message(
      i18n.language,
      "Vul een tijd in als 09:30",
      "Enter a time like 09:30",
    )
  );
};

// For an end time next to a field called startTime
export const endTime: TextFieldSingleValidation = (value, options) => {
  const result = time(value, options);
  if (result !== true || isEmpty(value)) return result;

  const { startTime } = options.siblingData as { startTime?: string };
  // Both are like 09:30, so they can be compared as text
  if (!startTime || !isTime(startTime) || value > startTime) return true;
  return message(
    options.req.i18n.language,
    "De eindtijd moet na de begintijd zijn",
    "The end time must be after the start time",
  );
};

/** For optional times that belong together: either both are filled in or neither. */
export const withSibling =
  (
    sibling: string,
    validate: TextFieldSingleValidation,
  ): TextFieldSingleValidation =>
  (value, options) => {
    const other = (options.siblingData as Record<string, unknown>)[sibling];
    if (isEmpty(value) && !isEmpty(other))
      return message(
        options.req.i18n.language,
        "Vul beide tijden in of geen van beide",
        "Enter both times or neither",
      );
    return validate(value, options);
  };

const POSTCODE = /^\s*(\d{4})\s*([a-z]{2})\s*$/i;

export const postcode: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    POSTCODE.test(value) ||
    message(
      i18n.language,
      "Vul een postcode in als 1012 AB",
      "Enter a postcode like 1012 AB",
    )
  );
};

// 1012ab becomes 1012 AB. Leaves anything else as it is.
export const formatPostcode = <T>(value: T): T | string => {
  const match = typeof value === "string" && value.match(POSTCODE);
  return match ? `${match[1]} ${match[2].toUpperCase()}` : value;
};

const isWebLink = (value: string): boolean => {
  // Not only URL.parse: that also accepts things like javascript: and spaces between two links
  if (!/^https?:\/\/\S+\s*$/.test(value)) return false;
  // A domain has a dot, so not https://instagram
  return /[^.]\.[^.]+$/.test(URL.parse(value)?.hostname ?? "");
};

export const url: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    isWebLink(value) ||
    message(
      i18n.language,
      "Vul een link in als https://naam.nl",
      "Enter a link like https://name.com",
    )
  );
};

// A page on a site like Instagram, so not its homepage
const linkTo =
  (site: string, domains: string[]): TextFieldSingleValidation =>
  (value, { required, req: { i18n, t } }) => {
    if (isEmpty(value)) return required ? t("validation:required") : true;
    const link = isWebLink(value) ? URL.parse(value) : null;
    const isOnSite = domains.some(
      (domain) =>
        // Also subdomains, like www. and m.
        link?.hostname === domain || link?.hostname.endsWith(`.${domain}`),
    );
    return (
      (isOnSite && link?.pathname !== "/") ||
      message(
        i18n.language,
        `Vul een link naar ${site} in`,
        `Enter a link to ${site}`,
      )
    );
  };

export const instagram = linkTo("Instagram", ["instagram.com"]);
export const facebook = linkTo("Facebook", ["facebook.com", "fb.com"]);

// The page of one Repair Café, so not the homepage of repaircafe.org
export const orgPage: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    (isWebLink(value) && !!getOrgSlug(value)) ||
    message(
      i18n.language,
      "Vul de link naar een cafépagina in",
      "Enter the link to a café's page",
    )
  );
};
