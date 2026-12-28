import { Metadata } from "next";
import { getCafe, getCafes } from "@/app/data/cafes";
import { getMovedSlug } from "@/app/data/redirects";
import { Event } from "@/app/types";
import getEvents from "@/app/actions/getEvents";
import EventsClient from "./page.client";
import { getTranslations } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";

const NUM_MONTHS = 12;

export async function generateMetadata(props: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale, slug } = params;

  const t = await getTranslations({ locale, namespace: "cafe-events" });
  const rc = await getCafe(slug, locale);
  const name = rc?.name || t("unknown.title");
  return {
    title: t("metadata.title", { name }),
  };
}

export default async function EventsServer(props: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const params = await props.params;

  const { slug, locale } = params;

  const rc = await getCafe(slug, locale);
  if (!rc) {
    const newSlug = await getMovedSlug("cafes", slug, await getCafes(locale));
    if (newSlug)
      permanentRedirect(getPathname({ href: `/events/${newSlug}`, locale }));
    notFound();
  }

  const events: Event[] = await getEvents({
    slug: rc.slug,
    numMonths: NUM_MONTHS,
    debug: true,
    locale,
  });

  return (
    <EventsClient
      rc={rc}
      initialEvents={events}
      numMonths={NUM_MONTHS}
      locale={locale}
    />
  );
}
