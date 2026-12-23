import getMapData from "@/app/utils/getMapData";
import MapClient from "./MapClient";
import { Suspense } from "react";

export default async function MapServer() {
  const mapData = await getMapData();
  return (
    <Suspense>
      <MapClient data={mapData} />
    </Suspense>
  );
}
