import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import ExternalLink from "@/app/icons/ExternalLink.svg?react";
import BasePage from "@/app/components/BasePage";
import DetailsSection from "@/app/components/DetailsSection";
import festivalsData from "@/data/data/festivals.json";
import { Festival } from "@/app/types";
import JsonLd from "@/app/components/JsonLd";
import getFestivalJsonLd from "./getFestivalJsonLd";
import getAlternates from "@/app/utils/getAlternates";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import useMultilingual from "@/app/utils/useMultilingual";
import getDateString from "@/app/utils/getDateString";
import ScrollToTop from "@/app/components/ScrollToTop";

export function generateStaticParams() {
  return festivalsData.map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale, slug } = params;

  const t = await getTranslations({ locale, namespace: "festival" });
  const festival = festivalsData.find((festival) => festival.slug === slug);
  const name = festival?.name || t("unknown.title");
  return {
    title: t("metadata.title", { name }),
    alternates: getAlternates(locale, `festival/${slug}`),
  };
}

function getMapsLink(adres: string) {
  const fullAdres = `${adres} Amsterdam`;
  return `https://maps.google.com?q=${encodeURIComponent(fullAdres)}`;
}

export default async function FestivalServer(props: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const params = await props.params;

  const { slug } = params;

  const festival = festivalsData.find(
    (festival) => festival.slug === slug,
  ) as Festival;
  if (!festival) notFound();

  return <FestivalClient festival={festival} />;
}

function FestivalClient({ festival }: { festival: Festival }) {
  const locale = useLocale();
  const t = useTranslations("festival");
  const multilingual = useMultilingual();

  const {
    name,
    dates: rawDates,
    description: rawDescription,
    startTime,
    endTime,
    location,
    address,
    link,
  } = festival;

  const description = multilingual(rawDescription);

  const dates = rawDates.map(
    (rawDate) =>
      `${getDateString(Temporal.PlainDate.from(rawDate), locale)} ${startTime} - ${endTime}`,
  );

  return (
    <BasePage title={name} enableBackHome side>
      <ScrollToTop selector="main" />
      <div className="flex grow flex-col gap-2 overflow-y-auto px-3 pb-3">
        <DetailsSection title={t("date")}>
          <ul className="flex flex-col gap-1">
            {dates.map((date) => (
              <li key={date}>{date}</li>
            ))}
          </ul>
        </DetailsSection>
        <DetailsSection title={t("information")}>{description}</DetailsSection>
        {link && (
          <Link
            href={link}
            className="flex gap-1"
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink className="shrink-0" />
            {t("moreInfo")}
          </Link>
        )}
        <DetailsSection title={t("location")}>{location}</DetailsSection>
        <DetailsSection title={t("address")}>
          <Link
            href={getMapsLink(address)}
            className="flex gap-1"
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink className="shrink-0" />
            {address}
          </Link>
        </DetailsSection>
      </div>
      <JsonLd jsonLd={getFestivalJsonLd(festival, locale)} />
    </BasePage>
  );
}
