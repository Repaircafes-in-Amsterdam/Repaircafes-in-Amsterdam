import { randomBytes } from "node:crypto";
import {
  addDataAndFileToRequest,
  type CollectionAfterLoginHook,
  type Endpoint,
  type PayloadRequest,
} from "payload";
import { getOwnIds, isAdmin, isManager, isOrganiser } from "./access";
import { getEmail, getOrigins } from "./environment";
import { type CollectionWithPages, collectionsWithPages } from "./pagePaths";
import type { User } from "./payload-types";
import { roles, type Role } from "./roles";

const EXPIRATION_DAYS = 7;

// It's in an email to an address the inviter chose, so not a place for a whole message
const MAX_NAME_LENGTH = 100;

const MESSAGES = {
  nl: {
    forbidden:
      "Je kunt alleen organisatoren uitnodigen, en als organisator alleen voor je eigen Repair Cafés en festivals.",
    invalidName: `Vul een naam in, van maximaal ${MAX_NAME_LENGTH} tekens.`,
    invalidEmail: "Vul een geldig e-mailadres in.",
    invalidRole: "Kies een rol.",
    invalidLinks: "Een van de Repair Cafés of festivals bestaat niet meer.",
    alreadyActive:
      'Diegene heeft al een account. Met "Wachtwoord vergeten?" op de inlogpagina kan die een nieuw wachtwoord kiezen.',
    otherRole:
      "Diegene heeft al een account, maar niet als organisator. Vraag een beheerder om het Repair Café of festival aan dat account toe te voegen.",
    alreadyLinked: "Diegene is al organisator hiervan.",
    exists: "Er is al een account met dit e-mailadres.",
    created:
      "Account aangemaakt, zonder e-mail. Open het om een API-sleutel te maken.",
    noEmail: "De website kan hier geen e-mails versturen.",
    failed: "Uitnodigen is niet gelukt. Probeer het later nog eens.",
    sendFailed:
      "Het account is er, maar de e-mail kon niet worden verstuurd. Nodig diegene opnieuw uit om het nog eens te proberen.",
    addedSendFailed:
      "Diegene is toegevoegd als organisator, maar de e-mail daarover kon niet worden verstuurd.",
    sent: (email: string) => `Uitnodiging verstuurd naar ${email}`,
    added: (email: string) =>
      `Toegevoegd als organisator, ${email} krijgt daar een e-mail over`,
    subject: "Uitnodiging voor Repair Cafés in Amsterdam",
    greeting: (name: string) => `Hallo ${name},`,
    unnamed: "zonder naam",
    intro: (inviter: string, role: string, names: string) =>
      `${inviter} heeft je uitgenodigd als ${role.toLowerCase()} van ${names || "de website Repair Cafés in Amsterdam"}. ${names && "Op de website Repair Cafés in Amsterdam houd je de gegevens daarvan bij. "}Kies via deze link een wachtwoord, daarna ben je meteen ingelogd:`,
    addedSubject: "Je bent toegevoegd als organisator",
    addedIntro: (inviter: string, names: string) =>
      `${inviter} heeft je toegevoegd als organisator van ${names}, op de website Repair Cafés in Amsterdam. Log in met je bestaande account om het te bekijken:`,
    privacy:
      "Mede-organisatoren en de beheerders van de website kunnen je naam, e-mailadres en telefoonnummer zien. Bezoekers niet.",
    expiration: `De link is ${EXPIRATION_DAYS} dagen geldig. Vraag daarna om een nieuwe uitnodiging.`,
    login: "Daarna log je in op:",
  },
  en: {
    forbidden:
      "You can only invite organisers, and as an organiser only for your own Repair Cafés and festivals.",
    invalidName: `Enter a name, of at most ${MAX_NAME_LENGTH} characters.`,
    invalidEmail: "Enter a valid email address.",
    invalidRole: "Choose a role.",
    invalidLinks: "One of the Repair Cafés or festivals no longer exists.",
    alreadyActive:
      'They already have an account. With "Forgot password?" on the login page they can choose a new password.',
    otherRole:
      "They already have an account, but not as an organiser. Ask an admin to add the Repair Café or festival to that account.",
    alreadyLinked: "They already are an organiser of this.",
    exists: "There already is an account with this email address.",
    created: "Account created, without an email. Open it to make an API key.",
    noEmail: "The website can't send emails here.",
    failed: "Inviting them didn't work. Try again later.",
    sendFailed:
      "The account exists, but the email couldn't be sent. Invite them again to retry.",
    addedSendFailed:
      "They're added as an organiser, but the email about it couldn't be sent.",
    sent: (email: string) => `Invitation sent to ${email}`,
    added: (email: string) =>
      `Added as an organiser, ${email} gets an email about it`,
    subject: "Invitation for Repair Cafés in Amsterdam",
    greeting: (name: string) => `Hi ${name},`,
    unnamed: "without a name",
    intro: (inviter: string, role: string, names: string) =>
      `${inviter} invited you as ${role.toLowerCase()} of ${names || "the website Repair Cafés in Amsterdam"}. ${names && "On the website Repair Cafés in Amsterdam you keep its information up to date. "}Choose a password with this link, after that you're logged in:`,
    addedSubject: "You've been added as an organiser",
    addedIntro: (inviter: string, names: string) =>
      `${inviter} added you as an organiser of ${names}, on the website Repair Cafés in Amsterdam. Log in with your existing account to see it:`,
    privacy:
      "Fellow organisers and the managers of the website can see your name, email address and phone number. Visitors can't.",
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

/** What someone becomes an organiser of */
type Links = Record<CollectionWithPages, number[]>;

const asIds = (value: unknown): number[] =>
  Array.isArray(value) ? [...new Set(value.map(Number))] : [];

/** Admins can invite everyone, community managers organisers, and organisers their fellow organisers. */
function canInvite(user: User, role: Role, links: Links): boolean {
  if (isAdmin(user)) return true;
  if (role !== "organiser") return false;
  if (isManager(user)) return true;
  return (
    isOrganiser(user) &&
    collectionsWithPages.some((collection) => links[collection].length) &&
    collectionsWithPages.every((collection) => {
      const own = getOwnIds(user, collection);
      return links[collection].every((id) => own.includes(id));
    })
  );
}

/** Like "Repair Café Jeltje en Het Ruilfestival". Undefined when one of them doesn't exist. */
async function describeLinks(
  req: PayloadRequest,
  links: Links,
): Promise<string | undefined> {
  const language = req.i18n.language === "nl" ? "nl" : "en";
  const names: string[] = [];
  for (const collection of collectionsWithPages) {
    const ids = links[collection];
    if (!ids.length) continue;
    if (!ids.every(Number.isSafeInteger)) return;
    const { docs } = await req.payload.find({
      collection,
      depth: 0,
      draft: true,
      joins: false,
      overrideAccess: true,
      pagination: false,
      req,
      select: { name: true },
      where: { id: { in: ids } },
    });
    if (docs.length !== ids.length) return;
    names.push(
      ...docs.map(({ name }) => {
        const text = name || MESSAGES[language].unnamed;
        return collection === "cafes" ? `Repair Café ${text}` : text;
      }),
    );
  }
  return new Intl.ListFormat(language).format(names);
}

/** Only adds, so it can't undo another invitation at the same moment */
async function addLinks(req: PayloadRequest, id: number, links: Links) {
  const added = collectionsWithPages.filter(
    (collection) => links[collection].length,
  );
  if (!added.length) return;
  await req.payload.db.updateOne({
    collection: "users",
    id,
    data: Object.fromEntries(
      added.map((collection) => [collection, { $push: links[collection] }]),
    ),
    req,
  });
}

/** With the text and the link on their own lines, and as HTML */
async function sendLines(
  { payload }: PayloadRequest,
  to: string,
  subject: string,
  lines: string[],
  link: string,
) {
  await payload.sendEmail({
    to,
    subject,
    text: lines.join("\n\n"),
    html: lines
      .map((line) =>
        line === link
          ? `<p><a href="${link}">${link}</a></p>`
          : `<p>${escapeHtml(line)}</p>`,
      )
      .join("\n"),
  });
}

/** For someone who already uses their account, so without a new password. */
async function addToActiveOrganiser(
  req: PayloadRequest,
  inviter: User,
  email: string,
  links: Links,
  names: string,
): Promise<Response> {
  const { payload } = req;
  const t = MESSAGES[req.i18n.language === "nl" ? "nl" : "en"];
  const refuse = (error: string) => Response.json({ error }, { status: 409 });

  const { docs } = await payload.find({
    collection: "users",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { email: { equals: email } },
  });
  const organiser = docs[0];
  if (!isOrganiser(organiser)) return refuse(t.otherRole);
  if (!names) return refuse(t.alreadyActive);
  const isLinked = collectionsWithPages.every((collection) => {
    const own = getOwnIds(organiser, collection);
    return links[collection].every((id) => own.includes(id));
  });
  if (isLinked) return refuse(t.alreadyLinked);

  await addLinks(req, organiser.id, links);
  const adminUrl = getAdminUrl(req);
  try {
    await sendLines(
      req,
      email,
      t.addedSubject,
      [
        t.greeting(organiser.name),
        t.addedIntro(inviter.name || inviter.email, names),
        adminUrl,
        t.privacy,
      ],
      adminUrl,
    );
  } catch (err) {
    payload.logger.error({ err, msg: "Couldn't email a new organiser" });
    return Response.json({ error: t.addedSendFailed }, { status: 502 });
  }
  return Response.json({ message: t.added(email) });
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
 * POST /api/users/invite with { name, email, role, cafes, festivals }. Creates an account with a password nobody knows, and
 * emails a link to choose one: the one of "Forgot password", but valid for longer. Inviting someone
 * again who hasn't logged in yet sends a new link. An assistant only gets an account, it uses an API key.
 *
 * The last two are ids of what an organiser gets linked to. An organiser who already uses their account
 * only gets those added, and an email about it.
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

    if (!user) return refuse(t.forbidden, 403);

    await addDataAndFileToRequest(req);
    const name = asText(req.data?.name);
    const email = asText(req.data?.email).toLowerCase();
    const role = roles.find(({ value }) => value === req.data?.role);
    if (!role) return refuse(t.invalidRole, 400);
    const isForOrganiser = role.value === "organiser";
    const links: Links = {
      cafes: isForOrganiser ? asIds(req.data?.cafes) : [],
      festivals: isForOrganiser ? asIds(req.data?.festivals) : [],
    };
    // First, so others don't find out anything
    if (!canInvite(user, role.value, links)) return refuse(t.forbidden, 403);
    if (!name || name.length > MAX_NAME_LENGTH)
      return refuse(t.invalidName, 400);
    if (!/^[^\s@<>",]+@[^\s@<>",]+\.[^\s@<>",]+$/.test(email))
      return refuse(t.invalidEmail, 400);
    if (role.value === "assistant") return createAssistant(req, name, email);
    // Payload would only log it, and say it's sent
    if (process.env.VERCEL_ENV && !getEmail(process.env))
      return refuse(t.noEmail, 503);

    const token = randomBytes(20).toString("hex");
    let names: string | undefined;
    try {
      names = await describeLinks(req, links);
      if (names === undefined) return refuse(t.invalidLinks, 400);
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
          // Organisers can't change the name someone else gave them
          name: isManager(user) ? name : (docs[0]?.name ?? name),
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
            // Only admins can change the role of someone who's invited
            ...(isAdmin(user) ? [] : [{ role: { equals: "organiser" } }]),
          ],
        },
      });
      if (!invited)
        return isForOrganiser
          ? await addToActiveOrganiser(req, user, email, links, names)
          : refuse(t.alreadyActive, 409);
      await addLinks(req, invited.id as number, links);
    } catch (err) {
      payload.logger.error({ err, msg: "Couldn't invite a user" });
      return refuse(t.failed, 500);
    }

    const adminUrl = getAdminUrl(req);
    const resetUrl = `${adminUrl}${payload.config.admin.routes.reset}/${token}`;
    const lines = [
      t.greeting(name),
      t.intro(user.name || user.email, role.label[language], names),
      resetUrl,
      t.expiration,
      ...(isForOrganiser ? [t.privacy] : []),
      `${t.login} ${adminUrl}`,
    ];
    try {
      await sendLines(req, email, t.subject, lines, resetUrl);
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
