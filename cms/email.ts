import type { PayloadRequest } from "payload";
import { getOrigins } from "./environment";
import type { OrganisedCollection } from "./pagePaths";

// Emails have all of it in Dutch first and then in English, since we don't know the language of who gets it:
// Payload only keeps that in a cookie
export const LANGUAGES = ["nl", "en"] as const;

type Language = (typeof LANGUAGES)[number];

const UNNAMED = { nl: "zonder naam", en: "without a name" };

/** What emails call a Repair Café or festival, like "Repair Café Jeltje" */
export function getTitle(
  collection: OrganisedCollection,
  name: string | null | undefined,
  language: Language,
): string {
  const text = name || UNNAMED[language];
  return collection === "cafes" ? `Repair Café ${text}` : text;
}

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("\n", "<br>");

/** Never the address of a request that pretends to be for another website, see getOrigins. */
export function getOrigin({ url }: PayloadRequest): string {
  const origins = getOrigins(process.env);
  const requested = new URL(url!).origin;
  return !origins.length || origins.includes(requested)
    ? requested
    : origins[0];
}

export const getAdminUrl = (req: PayloadRequest): string =>
  getOrigin(req) + req.payload.config.routes.admin;

/** With every text and the link on their own lines, and as HTML. A line separates the parts, like languages. */
export async function sendLines(
  { payload }: PayloadRequest,
  to: string,
  subject: string,
  parts: string[][],
  link: string,
  replyTo?: string,
) {
  await payload.sendEmail({
    to,
    ...(replyTo && { replyTo }),
    subject,
    text: parts.map((lines) => lines.join("\n\n")).join("\n\n---\n\n"),
    html: parts
      .map((lines) =>
        lines
          .map((line) =>
            line === link
              ? `<p><a href="${link}">${link}</a></p>`
              : `<p>${escapeHtml(line)}</p>`,
          )
          .join("\n"),
      )
      .join("\n<hr>\n"),
  });
}
