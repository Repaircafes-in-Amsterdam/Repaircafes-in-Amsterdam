import type { ArrayFieldValidation, TextFieldSingleValidation } from "payload";
import { getOrgSlug } from "../lookup/repairCafeOrg";
import { LOCALES } from "@/app/constants";
import { RESERVED_SLUGS } from "../pagePaths";
import {
  formatLink,
  isPostcode,
  isWebLink,
  toTime,
} from "../utils/formatInput";
import { getYouTubeId } from "../utils/youtube";

const isEmpty = (value: unknown): value is null | undefined | "" => !value;

const message = (language: string, nl: string, en: string) =>
  language === "nl" ? nl : en;

// Also accepts times like 9.30, they are corrected when saving, see timeFields
export const time: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    !!toTime(value) ||
    message(i18n.language, "Vul een tijd in als 9:30", "Enter a time like 9:30")
  );
};

/** For a required list. Payload's own message is about rows. */
export const atLeastOne =
  (nl: string, en: string): ArrayFieldValidation =>
  (value, { req: { i18n } }) =>
    // The admin only has the number of rows
    (Array.isArray(value) ? value.length : Number(value ?? 0)) > 0 ||
    message(i18n.language, nl, en);

// For an end time next to a field called startTime
export const endTime: TextFieldSingleValidation = (value, options) => {
  const result = time(value, options);
  if (result !== true || isEmpty(value)) return result;

  const { startTime } = options.siblingData as { startTime?: string };
  const start = startTime && toTime(startTime);
  // Both are like 09:30, so they can be compared as text
  if (!start || toTime(value)! > start) return true;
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

export const postcode: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    isPostcode(value) ||
    message(
      i18n.language,
      "Vul een postcode in als 1012 AB",
      "Enter a postcode like 1012 AB",
    )
  );
};

// Links also without https://, it's added when saving, see webLink
export const url: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    isWebLink(formatLink(value)) ||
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
    const text = formatLink(value);
    const link = isWebLink(text) ? URL.parse(text) : null;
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
  const link = formatLink(value);
  return (
    (isWebLink(link) && !!getOrgSlug(link)) ||
    message(
      i18n.language,
      "Vul de link naar een cafépagina in",
      "Enter the link to a café's page",
    )
  );
};

export const youTubeLink: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  return (
    !!getYouTubeId(value) ||
    message(
      i18n.language,
      "Vul de link naar een video op YouTube in",
      "Enter the link to a video on YouTube",
    )
  );
};

/** For a link in a text. That can also be an email address, phone number or path like /map. */
export const textLink: TextFieldSingleValidation = (value, options) => {
  // Then something is chosen from a list instead, see localizedRichText
  const { linkType } = (options.siblingData ?? {}) as { linkType?: string };
  if (linkType === "internal") return true;
  if (isEmpty(value)) return options.req.t("validation:required");
  return (
    /^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|tel:\+?[\d-]+|\/(?!\/)\S*)$/.test(
      value,
    ) ||
    isWebLink(value) ||
    message(
      options.req.i18n.language,
      "Vul een link in als https://naam.nl of mailto:info@naam.nl",
      "Enter a link like https://name.com or mailto:info@name.com",
    )
  );
};

/** For the menu: another website, or a path of our own like /map. The website adds the language to that. */
export const menuLink: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  // Browsers read // and /\ as the start of another website
  if (!/^\/(?![/\\])\S*$/.test(value))
    return (
      isWebLink(formatLink(value)) ||
      message(
        i18n.language,
        "Vul een link in als https://naam.nl of /map",
        "Enter a link like https://name.com or /map",
      )
    );
  const [, first] = value.split(/[/?#]/);
  return (
    !LOCALES.includes(first) ||
    message(
      i18n.language,
      `Laat /${first} aan het begin weg, de website voegt de taal zelf toe`,
      `Leave out /${first} at the start, the website adds the language itself`,
    )
  );
};

export const pageSlug: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value))
    return message(
      i18n.language,
      "Gebruik alleen kleine letters, cijfers en streepjes",
      "Only use lowercase letters, numbers and hyphens",
    );
  return (
    !RESERVED_SLUGS.includes(value) ||
    message(
      i18n.language,
      `De website heeft al een andere pagina op /${value}`,
      `The website already has another page at /${value}`,
    )
  );
};
