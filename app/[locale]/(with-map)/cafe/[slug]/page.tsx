import type { Metadata } from "next";
import { getPathname, Link } from "@/i18n/navigation";
import ChevronRight from "@/app/icons/ChevronRight.svg?react";
import Mail from "@/app/icons/Mail.svg?react";
import ExternalLink from "@/app/icons/ExternalLink.svg?react";
import HandHeart from "@/app/icons/HandHeart.svg?react";
import BasePage from "@/app/components/BasePage";
import DetailsSection from "@/app/components/DetailsSection";
import OpeningTimes from "@/app/components/OpeningTimes";
import { getCafe, getCafes } from "@/app/data/cafes";
import { getPaymentLink } from "@/app/data/donations";
import { getPreviewPath } from "@/app/data/preview";
import { getMovedSlug } from "@/app/data/redirects";
import { getDonationPath } from "@/cms/donationLink";
import { getPagePath } from "@/cms/pagePaths";
import type { Cafe } from "@/cms/payload-types";
import { Event } from "@/app/types";
import JsonLd from "@/app/components/JsonLd";
import getCafeJsonLd from "./getCafeJsonLd";
import getOpeningTimesText from "@/app/utils/getOpeningTimesText";
import describeNextOpening from "@/app/utils/describeNextOpening";
import getEvents from "@/app/actions/getEvents";
import getAlternates from "@/app/utils/getAlternates";
import Unconfirmed from "@/app/components/Unconfirmed";
import LinksSection from "@/app/components/LinksSection";
import { EnsurePreviewBar } from "@/app/components/PreviewBar";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { getMapsLink, getShortAddress } from "@/app/utils/getAddress";
import ScrollToTop from "@/app/components/ScrollToTop";

export async function generateMetadata(props: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale, slug } = params;

  const t = await getTranslations({ locale, namespace: "cafe" });
  const rc = await getCafe(slug, locale);
  const name = rc?.name || t("unknown.title");
  return {
    title: t("metadata.title", { name }),
    alternates: getAlternates(locale, `cafe/${slug}`),
  };
}

export default async function CafeServer(props: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const params = await props.params;

  const { slug, locale } = params;

  const rc = await getCafe(slug, locale);
  if (!rc) {
    const newSlug = await getMovedSlug("cafes", slug, await getCafes(locale));
    if (newSlug)
      permanentRedirect(
        getPathname({ href: getPagePath("cafes", newSlug), locale }),
      );
    notFound();
  }

  const events: Event[] = await getEvents({
    slug: rc.slug,
    numMonths: 3,
    locale,
  });
  const next = describeNextOpening(events, locale);

  return (
    <>
      <CafeClient
        rc={rc}
        next={next}
        canDonate={!!(await getPaymentLink(rc))}
      />
      {(await getPreviewPath()) && <EnsurePreviewBar />}
    </>
  );
}

function CafeClient({
  rc,
  next,
  canDonate,
}: {
  rc: Cafe;
  next?: string;
  canDonate: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("cafe");
  const openingDaysT = useTranslations("openingDays");

  const { closedText, doRepair, dontRepair, moreInfo } = rc;

  return (
    <BasePage title={rc.name} enableBackHome side>
      <ScrollToTop selector="main" />
      {!rc.verified && <Unconfirmed className="mb-1.5" />}
      <div className="flex grow flex-col gap-2 overflow-y-auto px-3 pb-3">
        {rc.openingTimes.length > 0 && (
          <DetailsSection title={t("open")}>
            <OpeningTimes rc={rc} />
          </DetailsSection>
        )}
        {next && <DetailsSection title={t("next")}>{next}</DetailsSection>}
        {closedText && (
          <DetailsSection title={t("closed")}>{closedText}</DetailsSection>
        )}
        {rc.address && (
          <DetailsSection title={t("address")}>
            <Link
              href={getMapsLink(rc)}
              className="flex items-center gap-1"
              rel="noreferrer"
              target="_blank"
              data-ph-capture-attribute-link-type="map"
            >
              <ExternalLink className="shrink-0" aria-hidden />
              {getShortAddress(rc)}
            </Link>
          </DetailsSection>
        )}
        {doRepair && (
          <DetailsSection title={t("doRepair")}>{doRepair}</DetailsSection>
        )}
        {dontRepair && (
          <DetailsSection title={t("dontRepair")}>{dontRepair}</DetailsSection>
        )}
        {moreInfo && (
          <DetailsSection title={t("moreInfo")}>{moreInfo}</DetailsSection>
        )}
        {rc.email && (
          <DetailsSection title={t("contact")}>
            <Link
              href={`mailto:${rc.email}`}
              className="flex items-center gap-1 break-all"
              data-ph-capture-attribute-link-type="email"
            >
              <Mail className="shrink-0" aria-hidden />
              {rc.email}
            </Link>
          </DetailsSection>
        )}
        <LinksSection
          title={t("links")}
          links={{ orgPage: rc.orgPage, website: rc.website }}
          name={rc.name}
        />
        <LinksSection
          title={t("social")}
          links={{ facebook: rc.facebook, instagram: rc.instagram }}
          name={rc.name}
        />
        {canDonate && (
          <DetailsSection title={t("donate.title")}>
            {/* Not a Link, that would already open the payment link to prefetch it */}
            <a
              href={getDonationPath(rc.slug)}
              className="flex items-center gap-1"
              rel="nofollow noreferrer"
              target="_blank"
              data-ph-capture-attribute-link-type="donate"
            >
              <HandHeart className="shrink-0" aria-hidden />
              {t("donate.link", { name: rc.name })}
            </a>
          </DetailsSection>
        )}
        <Link
          href="/repaircafes"
          className="mt-2 flex items-center gap-1"
          data-ph-capture-attribute-link-type="repaircafes"
        >
          <ChevronRight className="shrink-0" aria-hidden />
          {t("read-more-about-repair-cafes")}
        </Link>
      </div>
      <JsonLd
        jsonLd={getCafeJsonLd(
          rc,
          getOpeningTimesText(rc, openingDaysT, locale),
          t,
        )}
      />
    </BasePage>
  );
}
