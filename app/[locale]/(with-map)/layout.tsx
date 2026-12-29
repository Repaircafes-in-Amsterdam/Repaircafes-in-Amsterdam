import getEvents from "@/app/actions/getEvents";
import MapServer from "@/app/components/map/MapServer";
import { getPreviewPath } from "@/app/data/preview";
import { Event } from "@/app/types";
import ListPanel from "./ListPanel";

const NUM_MONTHS = 1;
export const dynamic = "force-dynamic";

export default async function Layout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }>,
) {
  const params = await props.params;

  const { locale } = params;

  const { children } = props;

  const events: Event[] = await getEvents({ numMonths: NUM_MONTHS, locale });
  const isPreview = (await getPreviewPath()) !== undefined;
  return (
    <>
      <ListPanel
        // A preview gets other events after saving or going to another page. Another key starts the
        // agenda afresh, without the events it loaded before that.
        key={isPreview ? crypto.randomUUID() : undefined}
        initialEvents={events}
        numMonths={NUM_MONTHS}
        locale={locale}
      />
      {children}
      <MapServer locale={locale} />
    </>
  );
}
