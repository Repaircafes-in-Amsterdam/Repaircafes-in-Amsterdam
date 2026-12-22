"use client";
import dynamic from "next/dynamic";
import { type ComponentProps, useLayoutEffect, useState } from "react";

// MapLibre only works in the browser, and its code is big, so it's loaded separately.
const LazyMap = dynamic(() => import("@/app/components/map/Map"), {
  ssr: false,
});

export default function DynamicMap(props: ComponentProps<typeof LazyMap>) {
  // Next.js hides pages you navigate away from (with React's <Activity>) instead of unmounting
  // them. That destroys the MapLibre map, but keeps the React state that refers to it, so the
  // markers would be missing when you return. A new key gives a fresh map instead.
  const [key, setKey] = useState(0);
  useLayoutEffect(() => () => setKey((key) => key + 1), []);

  return <LazyMap key={key} {...props} />;
}
