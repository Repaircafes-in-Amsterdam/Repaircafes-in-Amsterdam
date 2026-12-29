import type { Metadata } from "next";
import { getPathname, Link } from "@/i18n/navigation";
import ExternalLink from "@/app/icons/ExternalLink.svg?react";
import BasePage from "@/app/components/BasePage";
import DetailsSection from "@/app/components/DetailsSection";
import { getFestival, getFestivals } from "@/app/data/festivals";
import { getPreviewPath } from "@/app/data/preview";
import { getMovedSlug } from "@/app/data/redirects";
import type { Festival } from "@/cms/payload-types";
import JsonLd from "@/app/components/JsonLd";
import { EnsurePreviewBar } from "@/app/components/PreviewBar";
import getFestivalJsonLd from "./getFestivalJsonLd";
import getAlternates from "@/app/utils/getAlternates";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { getMapsLink, getShortAddress } from "@/app/utils/getAddress";
import getDateString from "@/app/utils/getDateString";
import getTimeRange from "@/app/utils/getTimeRange";
import { getPagePath } from "@/cms/pagePaths";
import { toDay } from "@/cms/utils/today";
import ScrollToTop from "@/app/components/ScrollToTop";

export async function generateMetadata(props: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale, slug } = params;

  const t = await getTranslations({ locale, namespace: "festival" });
  const festival = await getFestival(slug, locale);
  const name = festival?.name || t("unknown.title");
  return {
    title: t("metadata.title", { name }),
    alternates: getAlternates(locale, `festival/${slug}`),
  };
}

export default async function FestivalServer(props: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const params = await props.params;

  const { slug, locale } = params;

  const festival = await getFestival(slug, locale);
  if (!festival) {
    const newSlug = await getMovedSlug(
      "festivals",
      slug,
      await getFestivals(locale),
    );
    if (newSlug)
      permanentRedirect(
        getPathname({ href: getPagePath("festivals", newSlug), locale }),
      );
    notFound();
  }

  return (
    <>
      <FestivalClient festival={festival} />
      {(await getPreviewPath()) && <EnsurePreviewBar />}
    </>
  );
}

function FestivalClient({ festival }: { festival: Festival }) {
  const locale = useLocale();
  const t = useTranslations("festival");

  const { name, dates: rawDates, description, location, link } = festival;

  const dates = rawDates.map(
    ({ date }) =>
      `${getDateString(toDay(date), locale)} ${getTimeRange(festival)}`,
  );

  return (
    <BasePage title={name} enableBackHome side>
      <ScrollToTop selector="main" />
      <div className="flex grow flex-col gap-2 overflow-y-auto px-3 pb-3">
        {dates.length > 0 && (
          <DetailsSection title={t("date")}>
            <ul className="flex flex-col gap-1">
              {dates.map((date) => (
                <li key={date}>{date}</li>
              ))}
            </ul>
          </DetailsSection>
        )}
        {description && (
          <DetailsSection title={t("information")}>
            {description}
          </DetailsSection>
        )}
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
        {location && (
          <DetailsSection title={t("location")}>{location}</DetailsSection>
        )}
        {festival.address && (
          <DetailsSection title={t("address")}>
            <Link
              href={getMapsLink(festival)}
              className="flex gap-1"
              rel="noreferrer"
              target="_blank"
            >
              <ExternalLink className="shrink-0" />
              {getShortAddress(festival)}
            </Link>
          </DetailsSection>
        )}
      </div>
      {dates.length > 0 && <JsonLd jsonLd={getFestivalJsonLd(festival)} />}
    </BasePage>
  );
}
