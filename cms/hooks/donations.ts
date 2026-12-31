import type {
  CollectionAfterChangeHook,
  CollectionBeforeDeleteHook,
} from "payload";
import { type DonationEvent, sendDonationEmails } from "../donationEmails";
import type { Donation } from "../payload-types";

/** What others should know about. Nothing when a link that isn't approved yet changes again. */
export function getDonationEvent(
  doc: Pick<Donation, "approved" | "link">,
  previous?: Partial<Pick<Donation, "approved" | "link">>,
): DonationEvent | undefined {
  const isChanged = (doc.link || "") !== (previous?.link || "");
  if (!doc.approved)
    return doc.link && !previous?.link ? "submitted" : undefined;
  if (!previous?.approved) return doc.link ? "approved" : undefined;
  if (isChanged) return doc.link ? "changed" : "removed";
}

export const emailAboutDonations: CollectionAfterChangeHook<Donation> = async ({
  doc,
  operation,
  previousDoc,
  req,
}) => {
  const event = getDonationEvent(
    doc,
    operation === "update" ? previousDoc : undefined,
  );
  if (event) await sendDonationEmails(req, event, doc);
  return doc;
};

/** The database doesn't allow a payment link without its Repair Café. */
export const removeDonation: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  await req.payload.delete({
    collection: "donations",
    overrideAccess: true,
    req,
    where: { cafe: { equals: id } },
  });
};
