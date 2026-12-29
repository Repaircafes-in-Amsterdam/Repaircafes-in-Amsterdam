import { randomBytes } from "node:crypto";
import {
  addDataAndFileToRequest,
  type CollectionAfterLoginHook,
  type Endpoint,
  type PayloadRequest,
} from "payload";
import { isAdmin } from "./access";
import { getEmail, getOrigins } from "./environment";
import { roles, type Role } from "./roles";

const EXPIRATION_DAYS = 7;

const MESSAGES = {
  nl: {
    forbidden: "Alleen beheerders kunnen gebruikers uitnodigen.",
    invalidName: "Vul een naam in.",
    invalidEmail: "Vul een geldig e-mailadres in.",
    invalidRole: "Kies een rol.",
    alreadyActive:
      'Diegene heeft al een account. Met "Wachtwoord vergeten?" op de inlogpagina kan die een nieuw wachtwoord kiezen.',
    exists: "Er is al een account met dit e-mailadres.",
    created:
      "Account aangemaakt, zonder e-mail. Open het om een API-sleutel te maken.",
    noEmail: "De website kan hier geen e-mails versturen.",
    failed: "Uitnodigen is niet gelukt. Probeer het later nog eens.",
    sendFailed:
      "Het account is er, maar de e-mail kon niet worden verstuurd. Nodig diegene opnieuw uit om het nog eens te proberen.",
    sent: (email: string) => `Uitnodiging verstuurd naar ${email}`,
    subject: "Uitnodiging voor Repair Cafés in Amsterdam",
    greeting: (name: string) => `Hallo ${name},`,
    intro: (inviter: string, role: string) =>
      `${inviter} heeft je uitgenodigd als ${role.toLowerCase()} van de website Repair Cafés in Amsterdam. Kies via deze link een wachtwoord, daarna ben je meteen ingelogd:`,
    expiration: `De link is ${EXPIRATION_DAYS} dagen geldig. Vraag daarna om een nieuwe uitnodiging.`,
    login: "Daarna log je in op:",
  },
  en: {
    forbidden: "Only admins can invite users.",
    invalidName: "Enter a name.",
    invalidEmail: "Enter a valid email address.",
    invalidRole: "Choose a role.",
    alreadyActive:
      'They already have an account. With "Forgot password?" on the login page they can choose a new password.',
    exists: "There already is an account with this email address.",
    created: "Account created, without an email. Open it to make an API key.",
    noEmail: "The website can't send emails here.",
    failed: "Inviting them didn't work. Try again later.",
    sendFailed:
      "The account exists, but the email couldn't be sent. Invite them again to retry.",
    sent: (email: string) => `Invitation sent to ${email}`,
    subject: "Invitation for Repair Cafés in Amsterdam",
    greeting: (name: string) => `Hi ${name},`,
    intro: (inviter: string, role: string) =>
      `${inviter} invited you as ${role.toLowerCase()} of the website Repair Cafés in Amsterdam. Choose a password with this link, after that you're logged in:`,
    expiration: `The link is valid for ${EXPIRATION_DAYS} days. After that, ask for a new invitation.`,
    login: "Later on you log in at:",
  },
};

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const asText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

/** Never the address of a request that pretends to be for another website, see getOrigins. */
function getAdminUrl({ url, payload }: PayloadRequest): string {
  const origins = getOrigins(process.env);
  const requested = new URL(url!).origin;
  const origin =
    !origins.length || origins.includes(requested) ? requested : origins[0];
  return `${origin}${payload.config.routes.admin}`;
}

async function createAssistant(
  req: PayloadRequest,
  name: string,
  email: string,
): Promise<Response> {
  const { payload } = req;
  const t = MESSAGES[req.i18n.language === "nl" ? "nl" : "en"];
  try {
    const { totalDocs } = await payload.count({
      collection: "users",
      overrideAccess: true,
      req,
      where: { email: { equals: email } },
    });
    if (totalDocs) return Response.json({ error: t.exists }, { status: 409 });
    await payload.create({
      collection: "users",
      data: {
        name,
        email,
        role: "assistant",
        // Nobody knows it, and nobody needs it
        password: randomBytes(32).toString("base64url"),
      },
      overrideAccess: true,
      req,
    });
  } catch (err) {
    payload.logger.error({ err, msg: "Couldn't create an assistant" });
    return Response.json({ error: t.failed }, { status: 500 });
  }
  return Response.json({ message: t.created });
}

/**
 * POST /api/users/invite with { name, email, role }. Creates an account with a password nobody knows, and
 * emails a link to choose one: the one of "Forgot password", but valid for longer. Inviting someone
 * again who hasn't logged in yet sends a new link. An assistant only gets an account, it uses an API key.
 */
export const inviteEndpoint: Endpoint = {
  path: "/invite",
  method: "post",
  handler: async (req) => {
    const { payload, user } = req;
    const language = req.i18n.language === "nl" ? "nl" : "en";
    const t = MESSAGES[language];
    const refuse = (error: string, status: number) =>
      Response.json({ error }, { status });

    if (!user || !isAdmin(user)) return refuse(t.forbidden, 403);

    await addDataAndFileToRequest(req);
    const name = asText(req.data?.name);
    const email = asText(req.data?.email).toLowerCase();
    const role = roles.find(({ value }) => value === req.data?.role);
    if (!name) return refuse(t.invalidName, 400);
    if (!/^[^\s@<>",]+@[^\s@<>",]+\.[^\s@<>",]+$/.test(email))
      return refuse(t.invalidEmail, 400);
    if (!role) return refuse(t.invalidRole, 400);
    if (role.value === "assistant") return createAssistant(req, name, email);
    // Payload would only log it, and say it's sent
    if (process.env.VERCEL_ENV && !getEmail(process.env))
      return refuse(t.noEmail, 503);

    const token = randomBytes(20).toString("hex");
    try {
      const { docs } = await payload.find({
        collection: "users",
        depth: 0,
        limit: 1,
        overrideAccess: true,
        req,
        where: { email: { equals: email } },
      });
      const invitedUntil = new Date(
        Date.now() + EXPIRATION_DAYS * 24 * 60 * 60 * 1000,
      ).toISOString();
      const data = { name, role: role.value as Role, invitedUntil };
      if (!docs.length)
        await payload.create({
          collection: "users",
          data: {
            ...data,
            email,
            password: randomBytes(32).toString("base64url"),
          },
          overrideAccess: true,
          req,
        });
      // At once, and only while they're still invited. They might accept an earlier invitation right
      // now, or be invited by someone else with another role. The link that works should always be the
      // one of the email with the right role. The token is what Payload's forgotPassword would set.
      const invited = await payload.db.updateOne({
        collection: "users",
        data: {
          ...data,
          resetPasswordToken: token,
          resetPasswordExpiration: invitedUntil,
          // Only assistants have a key, and this skips the hook of Users that takes care of that
          enableAPIKey: false,
          apiKey: null,
          apiKeyIndex: null,
        },
        options: { atomic: true },
        req,
        where: {
          and: [
            { email: { equals: email } },
            { invitedUntil: { exists: true } },
          ],
        },
      });
      if (!invited) return refuse(t.alreadyActive, 409);
    } catch (err) {
      payload.logger.error({ err, msg: "Couldn't invite a user" });
      return refuse(t.failed, 500);
    }

    const adminUrl = getAdminUrl(req);
    const resetUrl = `${adminUrl}${payload.config.admin.routes.reset}/${token}`;
    const lines = [
      t.greeting(name),
      t.intro(user.name || user.email, role.label[language]),
      resetUrl,
      t.expiration,
      `${t.login} ${adminUrl}`,
    ];
    try {
      await payload.sendEmail({
        to: email,
        subject: t.subject,
        text: lines.join("\n\n"),
        html: lines
          .map((line) =>
            line === resetUrl
              ? `<p><a href="${resetUrl}">${resetUrl}</a></p>`
              : `<p>${escapeHtml(line)}</p>`,
          )
          .join("\n"),
      });
    } catch (err) {
      payload.logger.error({ err, msg: "Couldn't send an invitation" });
      return refuse(t.sendFailed, 502);
    }
    return Response.json({ message: t.sent(email) });
  },
};

/** Someone who's invited becomes active on their first login. Choosing a password logs them in too. */
export const acceptInvitation: CollectionAfterLoginHook = async ({
  req,
  user,
}) => {
  if (!user.invitedUntil) return user;
  // Straight in the database, since this isn't an edit
  await req.payload.db.updateOne({
    collection: "users",
    id: user.id,
    data: { invitedUntil: null },
    req,
  });
  return { ...user, invitedUntil: null, status: "active" };
};
