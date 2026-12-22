import { Suspense } from "react";
import { Metadata } from "next";
import data from "@/data/data/cafes.json";
import { RC } from "@/app/types";
import getEvents from "@/app/actions/getEvents";
import EventsClient, { EventList } from "./page.client";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

const NUM_MONTHS = 12;

export function generateStaticParams() {
  return data.map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale, slug } = params;

  const t = await getTranslations({ locale, namespace: "cafe-events" });
  const rc = data.find((rc) => rc.slug === slug);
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

  const rc = data.find((rc) => rc.slug === slug) as RC;
  if (!rc) notFound();

  return (
    <EventsClient rc={rc}>
      <Suspense>
        <CurrentEvents slug={rc.slug} locale={locale} />
      </Suspense>
    </EventsClient>
  );
}

// Rendered on each request, since it depends on the current time.
async function CurrentEvents({
  slug,
  locale,
}: {
  slug: string;
  locale: string;
}) {
  const events = await getEvents({
    slug,
    numMonths: NUM_MONTHS,
    debug: true,
    locale,
  });
  return (
    <EventList
      slug={slug}
      initialEvents={events}
      numMonths={NUM_MONTHS}
      locale={locale}
    />
  );
}
