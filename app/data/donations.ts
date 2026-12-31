import "server-only";
import type { Cafe } from "@/cms/payload-types";
import { sampleDonationLinks } from "@/cms/sample-data/donations";
import { cached, getCms, hasDatabase } from "./database";

const findDonations = cached("donations", async () => {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: "donations",
    depth: 0,
    // Visitors can't read these themselves, they only get the approved ones
    overrideAccess: true,
    pagination: false,
    where: { approved: { equals: true } },
    select: { cafe: true, link: true },
  });
  return docs.map(({ cafe, link }) => ({
    cafe: typeof cafe === "object" ? cafe.id : cafe,
    link,
  }));
});

/** The current payment link of a Repair Café, only when it's approved. */
export async function getPaymentLink({
  id,
  slug,
}: Pick<Cafe, "id" | "slug">): Promise<string | undefined> {
  if (!hasDatabase()) return sampleDonationLinks[slug];
  const donations = await findDonations();
  return donations.find(({ cafe }) => cafe === id)?.link || undefined;
}
