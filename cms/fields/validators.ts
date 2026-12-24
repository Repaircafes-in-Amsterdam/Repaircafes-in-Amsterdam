import type { TextFieldSingleValidation } from "payload";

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

export const url: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (isEmpty(value)) return required ? t("validation:required") : true;
  // Not only URL.canParse: that also accepts things like javascript:
  return (
    (/^https?:\/\//.test(value) && URL.canParse(value)) ||
    message(
      i18n.language,
      "Vul een link in die begint met https://",
      "Enter a link that starts with https://",
    )
  );
};
