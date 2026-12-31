import { notFound, redirect } from "next/navigation";
import { getCafes } from "@/app/data/cafes";
import { getPaymentLink } from "@/app/data/donations";
import { getMovedSlug } from "@/app/data/redirects";

// Payment links change, so nobody should remember where this goes
export const dynamic = "force-dynamic";

/**
 * The permanent donation URL of a Repair Café, for on a printed QR code. A page and not a route, so
 * without a payment link it's the normal "not found" page.
 */
export default async function Donate({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const cafes = await getCafes(locale);
  const find = (slug?: string) => cafes.find((cafe) => cafe.slug === slug);
  // Printed codes keep working when the slug changes
  const cafe = find(slug) ?? find(await getMovedSlug("cafes", slug, cafes));
  const link = cafe && (await getPaymentLink(cafe));
  if (!link) notFound();
  // Temporary (307)
  redirect(link);
}
