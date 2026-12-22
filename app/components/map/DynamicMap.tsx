"use client";
import dynamic from "next/dynamic";

// MapLibre only works in the browser, and its code is big, so it's loaded separately.
const DynamicMap = dynamic(() => import("@/app/components/map/Map"), {
  ssr: false,
});

export default DynamicMap;
