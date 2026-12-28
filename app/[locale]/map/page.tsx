import { Suspense } from "react";
import { Metadata } from "next";
import getAlternates from "@/app/utils/getAlternates";
import getMapData from "@/app/utils/getMapData";
import ClientPage from "./page.client";
import { getTranslations } from "next-intl/server";

// Cafés can start or stop on a date, so make this page again every hour
export const revalidate = 3600;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const t = await getTranslations({ locale, namespace: "map.metadata" });

  return {
    title: t("title"),
    description: t("description"),
    alternates: getAlternates(locale, "map"),
  };
}

export default async function Page(props: {
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;

  const { locale } = params;

  const mapData = await getMapData(locale);
  return (
    <>
      <Suspense>
        <ClientPage data={mapData} />
      </Suspense>
    </>
  );
}
