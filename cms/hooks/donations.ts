import {
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type FieldHook,
  ValidationError,
} from "payload";
import { type DonationEvent, sendDonationEmails } from "../donationEmails";
import { getPagePath } from "../pagePaths";
import type { Cafe, Donation } from "../payload-types";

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
  // The request can leave fields out of its response, and then they aren't in this document either
  const saved = await req.payload.findByID({
    collection: "donations",
    id: doc.id,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const event = getDonationEvent(
    saved,
    operation === "update" ? previousDoc : undefined,
  );
  if (event) await sendDonationEmails(req, event, saved);
  return doc;
};

/**
 * There has to be something to approve, otherwise the first link of an organiser would work without
 * anyone checking it. After that the link can be empty for a while.
 */
export const approveOnlyLinks: CollectionBeforeChangeHook<Donation> = ({
  collection,
  data,
  originalDoc,
  req,
}) => {
  const link = data.link === undefined ? originalDoc?.link : data.link;
  if (!data.approved || originalDoc?.approved || link) return data;
  const message =
    req.i18n.language === "nl"
      ? "Vul eerst een betaallink in"
      : "Enter a payment link first";
  throw new ValidationError(
    {
      collection: collection.slug,
      errors: [{ message, path: "approved" }],
      req,
    },
    req.t,
  );
};

/**
 * Refuses the old slug of another Repair Café with donations. That's still on its printed QR codes, so
 * its donations would go to this one.
 */
export const keepDonationUrls: FieldHook<Cafe, string | undefined> = async ({
  collection,
  originalDoc,
  req,
  value,
}) => {
  // Festivals have the same field, but no donations
  if (collection?.slug !== "cafes" || !value || value === originalDoc?.slug)
    return value;
  const { docs } = await req.payload.find({
    collection: "redirects",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { from: { equals: getPagePath("cafes", value) } },
  });
  const to = docs[0]?.to;
  if (to?.relationTo !== "cafes") return value;
  const cafe = typeof to.value === "object" ? to.value.id : to.value;
  if (cafe === originalDoc?.id) return value;
  const { totalDocs } = await req.payload.count({
    collection: "donations",
    overrideAccess: true,
    req,
    where: { cafe: { equals: cafe }, approved: { equals: true } },
  });
  if (!totalDocs) return value;

  const message =
    req.i18n.language === "nl"
      ? `"${value}" staat nog op de QR-codes voor donaties van een ander Repair Café. Kies een andere naam of slug.`
      : `"${value}" is still on the QR codes for donations of another Repair Café. Choose another name or slug.`;
  throw new ValidationError(
    {
      collection: collection.slug,
      // Organisers don't see the slug, so the message has to be in the label
      errors: [{ label: message, message, path: "slug" }],
      req,
    },
    req.t,
  );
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
