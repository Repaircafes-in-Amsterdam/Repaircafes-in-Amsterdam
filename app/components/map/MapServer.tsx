import getMapData from "@/app/utils/getMapData";
import MapClient from "./MapClient";
import { Suspense } from "react";

export default async function MapServer({ locale }: { locale: string }) {
  const mapData = await getMapData(locale);
  return (
    <Suspense>
      <MapClient data={mapData} />
    </Suspense>
  );
}
