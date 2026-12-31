import { BASE_URL } from "@/app/constants";

/** The path that stays the same, for on a printed QR code. Short, since that gives a simpler code. */
export const getDonationPath = (slug: string) => `/d/${slug}`;

/** Always on the live website, also while testing somewhere else. Otherwise the wrong one gets printed. */
export const getDonationUrl = (slug: string) =>
  new URL(getDonationPath(slug), BASE_URL).href;

/** Whether visitors can be sent there. Not to our own website, that could keep redirecting to itself. */
export function isDonationLink(value: string): boolean {
  const link = URL.parse(value);
  const ownHost = new URL(BASE_URL).hostname;
  return (
    link?.protocol === "https:" &&
    !link.username &&
    !link.password &&
    link.hostname !== ownHost &&
    !link.hostname.endsWith(`.${ownHost}`)
  );
}
