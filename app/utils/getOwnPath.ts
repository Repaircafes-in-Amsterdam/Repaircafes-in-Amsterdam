import { BASE_URL } from "@/app/constants";
import { routing } from "@/i18n/routing";

/**
 * The path of a link to a page of our own website, without the language, so it can follow the one of the
 * visitor. Undefined for other websites, and for files and the admin.
 */
export default function getOwnPath(link: string): string | undefined {
  const url = URL.parse(link, BASE_URL);
  if (!url || url.origin !== new URL(BASE_URL).origin) return;
  const [, first, ...rest] = url.pathname.split("/");
  const segments = routing.locales.includes(first) ? rest : [first, ...rest];
  if (["api", "admin"].includes(segments[0]) || url.pathname.includes("."))
    return;
  return `/${segments.join("/")}${url.search}${url.hash}`;
}
