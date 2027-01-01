"use client";
import { useState, type ComponentProps, type ReactNode } from "react";
import dynamic from "next/dynamic";

// MapLibre only works in the browser, and its code is big, so it's loaded separately.
const Map = dynamic(() => import("@/app/components/map/Map"), {
  ssr: false,
});

/** The map with its credits. Children are shown at the bottom, over the map and below the credits. */
export default function DynamicMap({
  children,
  ...mapProps
}: Omit<ComponentProps<typeof Map>, "creditsContainer"> & {
  children?: ReactNode;
}) {
  const [creditsContainer, setCreditsContainer] =
    useState<HTMLDivElement | null>(null);
  return (
    <div className="relative h-full w-full">
      <Map {...mapProps} creditsContainer={creditsContainer} />
      {/* Only the credits and children catch clicks, the map stays usable next to the credits. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col *:pointer-events-auto">
        <div
          ref={setCreditsContainer}
          className="attrib-link:text-blue! attrib:bg-white! self-end text-xs/5"
        />
        {children}
      </div>
    </div>
  );
}
