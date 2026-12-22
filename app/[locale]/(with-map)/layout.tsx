import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import getEvents from "@/app/actions/getEvents";
import MapServer from "@/app/components/map/MapServer";
import EventList from "./EventList";
import ListPanel from "./ListPanel";

const NUM_MONTHS = 1;

export default async function Layout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }>,
) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale });

  return (
    <>
      <ListPanel>
        <Suspense fallback={<p className="px-3">{t("loading-more")}</p>}>
          <CurrentEvents locale={locale} />
        </Suspense>
      </ListPanel>
      {props.children}
      <MapServer />
    </>
  );
}

// Rendered on each request, since events disappear from the list once they've ended.
async function CurrentEvents({ locale }: { locale: string }) {
  const events = await getEvents({ numMonths: NUM_MONTHS, locale });
  return (
    <EventList initialEvents={events} numMonths={NUM_MONTHS} locale={locale} />
  );
}
