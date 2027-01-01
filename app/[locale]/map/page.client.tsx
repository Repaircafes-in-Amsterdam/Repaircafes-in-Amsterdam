"use client";
import MapPanel from "./MapPanel";
import { MapRC } from "@/app/types";
import Map from "@/app/components/map/DynamicMap";
import { preloadMapWorker } from "@/app/components/map/mapWorker";
import useActive from "./useActive";
import { useTranslations } from "next-intl";

export default function ClientPage({ data }: { data: MapRC[] }) {
  preloadMapWorker();
  const { value, setValue } = useActive();
  const activeData = data.find((rc) => rc.slug === value);
  const t = useTranslations("map");

  return (
    <div className="relative flex h-full w-full flex-col">
      <h1 className="sr-only">{t("title")}</h1>
      <Map data={data} active={value} onSelect={setValue}>
        {activeData && (
          <MapPanel active={activeData} onClose={() => setValue("")} />
        )}
      </Map>
    </div>
  );
}
