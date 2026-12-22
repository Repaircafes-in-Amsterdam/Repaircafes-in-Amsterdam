import getMapData from "@/app/utils/getMapData";
import MapClient, { MapFrame } from "./MapClient";
import { Suspense } from "react";

export default function MapServer() {
  const mapData = getMapData();
  return (
    <Suspense fallback={<MapFrame />}>
      <MapClient data={mapData} />
    </Suspense>
  );
}
