import type { Cafe } from "../payload-types";
import { findAddress, type FoundAddress, TIMEOUT } from "./address";

export type FoundCafe = {
  address?: FoundAddress;
  email?: Cafe["email"];
  website?: Cafe["website"];
};

type OrgCafe = {
  address: string | null;
  coordinate: string | null;
  email: string | null;
  external_link: string | null;
};

/** The last part of a link like https://www.repaircafe.org/en/cafe/repair-cafe-diemen/ */
export function getOrgSlug(link: string): string | undefined {
  const url = URL.parse(link.trim());
  if (!url || !/^(www\.)?repaircafe\.org$/.test(url.hostname)) return;
  return url.pathname.match(/^(?:\/[a-z]{2})?\/cafe\/([^/]+)\/?$/)?.[1];
}

const POSTCODE = /\b(\d{4})\s?([A-Z]{2})\b/;

/** They write addresses like "Buurthuis, Dorpsstraat 5, 1111 AB Diemen, Nederland" or "Dorpsstraat 5, Diemen, 1111 AB". */
export function parseOrgAddress(text: string): FoundAddress | undefined {
  const parts = text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && !/^(Nederland|Netherlands)$/.test(part));
  const postcode = text.match(POSTCODE);
  // The house number can be missing
  const index = Math.max(
    parts.findIndex((part) => /\p{L}.*\s\d+/u.test(part)),
    0,
  );
  const address = parts[index];
  if (!address) return;
  const city = parts
    .slice(index + 1)
    .map((part) => part.replace(POSTCODE, "").trim())
    .find(Boolean);
  return {
    address,
    postcode: postcode ? `${postcode[1]} ${postcode[2]}` : undefined,
    city: city ?? "Amsterdam",
  };
}

function getWebsite(link: string | null) {
  if (!link) return;
  const website = /^https?:\/\//i.test(link) ? link : `https://${link}`;
  const url = URL.parse(website);
  // Some link to their page on our website, or to repaircafe.org itself
  if (!url || /(^|\.)repaircafe\.(org|amsterdam)$/.test(url.hostname)) return;
  return website;
}

/** Gets what repaircafe.org knows about a Repair Café, or nothing when it doesn't exist there. */
export async function findOnRepairCafeOrg(
  slug: string,
): Promise<FoundCafe | undefined> {
  const response = await fetch(
    `https://www.repaircafe.org/wp-json/v1/cafe?${new URLSearchParams({ slug })}`,
    { signal: AbortSignal.timeout(TIMEOUT) },
  );
  if (!response.ok)
    throw new Error(`repaircafe.org responded with ${response.status}`);
  const [cafe]: OrgCafe[] = await response.json();
  if (!cafe) return;

  let address = parseOrgAddress(cafe.address ?? "");
  if (address) {
    const { isExact, addresses } = await findAddress(
      address.address,
      address.city,
      address.postcode ?? undefined,
    );
    if (isExact) address = addresses[0];
    else {
      const [latitude, longitude] = (cafe.coordinate ?? "")
        .split(",")
        .map((degrees) => Number(Number.parseFloat(degrees).toFixed(6)));
      if (latitude && longitude) address = { ...address, latitude, longitude };
    }
  }
  return {
    address,
    email: cafe.email?.trim() || undefined,
    website: getWebsite(cafe.external_link),
  };
}
