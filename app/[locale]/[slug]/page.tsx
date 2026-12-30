import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import BasePage from "@/app/components/BasePage";
import PageContent from "@/app/components/PageContent";
import { EnsurePreviewBar } from "@/app/components/PreviewBar";
import { getPage, getPages, getPublishedPages } from "@/app/data/pages";
import { getPreviewPath } from "@/app/data/preview";
import { getMovedSlug } from "@/app/data/redirects";
import getAlternates from "@/app/utils/getAlternates";
import { getPagePath } from "@/cms/pagePaths";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string; slug: string }> };

// Texts can have the number of Repair Cafés, and those can start or stop on a date, so make the pages
// again every hour
export const revalidate = 3600;

// The other ones, like a page that's added later, are made on their first visit
export async function generateStaticParams() {
  const pages = await getPublishedPages(routing.defaultLocale);
  return pages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = await getPage(slug, locale);
  if (!page) return {};

  const t = await getTranslations({ locale, namespace: "page.metadata" });
  return {
    title: t("title", { title: page.title }),
    description: page.description,
    alternates: getAlternates(locale, slug),
  };
}

/** Any page of the CMS, like /about. */
export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  const page = await getPage(slug, locale);
  if (!page) {
    const newSlug = await getMovedSlug("pages", slug, await getPages(locale));
    if (newSlug)
      permanentRedirect(
        getPathname({ href: getPagePath("pages", newSlug), locale }),
      );
    notFound();
  }

  return (
    <BasePage title={page.title}>
      <PageContent content={page.content} locale={locale} />
      {(await getPreviewPath()) && <EnsurePreviewBar />}
    </BasePage>
  );
}
