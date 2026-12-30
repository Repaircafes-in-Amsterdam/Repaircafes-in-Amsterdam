import {
  type CollectionBeforeOperationHook,
  type CollectionBeforeValidateHook,
  type PayloadRequest,
  ValidationError,
} from "payload";

const MIN_LENGTH = 6;

/**
 * Payload itself asks for at least 3 characters, which can't be changed. This replaces its message, since
 * otherwise someone is first told 3 and then 6. No other field here has a minimum length.
 */
export const passwordTexts = {
  nl: {
    longerThanMin: `Kies een wachtwoord van minstens ${MIN_LENGTH} tekens.`,
  },
  en: {
    longerThanMin: `Choose a password of at least ${MIN_LENGTH} characters.`,
  },
};

function requireLength(
  password: unknown,
  collection: string,
  req: PayloadRequest,
) {
  if (typeof password !== "string" || password.length >= MIN_LENGTH) return;
  const language = req.i18n.language === "nl" ? "nl" : "en";
  throw new ValidationError(
    {
      collection,
      errors: [
        { message: passwordTexts[language].longerThanMin, path: "password" },
      ],
      req,
    },
    req.t,
  );
}

/** For the account page and new users. Runs after the access checks. */
export const checkPassword: CollectionBeforeValidateHook = ({
  collection,
  data,
  req,
}) => requireLength(data?.password, collection.slug, req);

/** For the link of an invitation or "Forgot password", the hook above doesn't get that password. */
export const checkResetPassword: CollectionBeforeOperationHook = ({
  args,
  collection,
  operation,
  req,
}) => {
  if (operation !== "resetPassword") return;
  const { data } = args as { data?: { password?: unknown } };
  requireLength(data?.password, collection.slug, req);
};
