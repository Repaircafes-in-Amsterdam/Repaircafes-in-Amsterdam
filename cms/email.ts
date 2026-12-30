import type { PayloadRequest } from "payload";
import { getOrigins } from "./environment";
import type { CollectionWithPages } from "./pagePaths";

const UNNAMED = { nl: "zonder naam", en: "without a name" };

/** What emails call a Repair Café or festival, like "Repair Café Jeltje" */
export function getTitle(
  collection: CollectionWithPages,
  name: string | null | undefined,
  language: "nl" | "en",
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

/** With the text and the link on their own lines, and as HTML */
export async function sendLines(
  { payload }: PayloadRequest,
  to: string,
  subject: string,
  lines: string[],
  link: string,
  replyTo?: string,
) {
  await payload.sendEmail({
    to,
    ...(replyTo && { replyTo }),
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
