import { getCafes } from "@/app/data/cafes";
import BasePage from "@/app/components/BasePage";
import { Metadata } from "next";
import { EventRC } from "@/app/types";
import ListItem from "./ListItem";
import { getTranslations } from "next-intl/server";

// Cafés can start or stop on a date, so make this page again every hour
export const revalidate = 3600;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const t = await getTranslations({
    locale,
    namespace: "events.metadata",
  });

  return {
    title: t("title"),
  };
}

export default async function Page(props: {
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;

  const { locale } = params;

  const t = await getTranslations({ locale, namespace: "events" });
  const cafes = await getCafes(locale);
  const rcs: EventRC[] = cafes.map((rc) => ({
    name: rc.name,
    slug: rc.slug,
    district: rc.district,
    verified: rc.verified,
  }));
  return (
    <BasePage title={t("title")}>
      {rcs.map((rc) => (
        <ListItem key={rc.slug} rc={rc} />
      ))}
    </BasePage>
  );
}
