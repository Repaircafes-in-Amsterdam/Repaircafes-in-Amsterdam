import "@/app/globals.css";
import { ReactNode } from "react";
import { Inter } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import TopBar from "../TopBar";
import classes from "@/app/utils/classes";
import getAlternates from "@/app/utils/getAlternates";
import HoverResetter from "@/app/components/HoverResetter";
import CSPostHogProvider from "../CSPostHogProvider";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import SuspendedPostHogTracker from "../components/PostHogTracker";
import PreviewBar from "../components/PreviewBar";
import { getMenu } from "../data/menu";
import { getPreviewBar } from "../data/preview";
import { colors } from "@/colors.mjs";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    title: t("title"),
    description: t("description"),
    keywords: t("keywords"),
    alternates: getAlternates(locale),
  };
}

export const viewport: Viewport = { themeColor: colors.blue.DEFAULT };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout(
  props: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>,
) {
  const params = await props.params;

  const { locale } = params;

  const { children } = props;

  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  const preview = await getPreviewBar(locale);
  const links = await getMenu(locale);

  return (
    <html lang={locale}>
      <CSPostHogProvider isPreview={!!preview}>
        <NextIntlClientProvider>
          <body
            // Prevent FOUC
            style={{ display: "none" }}
            className={classes(
              inter.variable,
              "text-blue selection:bg-orange scrollbar-thumb-orange flex! h-dvh scrollbar-track-white flex-col font-sans selection:text-white",
            )}
          >
            <SuspendedPostHogTracker locale={locale} />
            {preview && <PreviewBar {...preview} />}
            <TopBar links={links} />
            <main className="flex min-h-px w-full shrink grow justify-center overflow-y-auto">
              {children}
            </main>
            <HoverResetter />
          </body>
        </NextIntlClientProvider>
      </CSPostHogProvider>
    </html>
  );
}
