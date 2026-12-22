"use client";
import { useParams } from "next/navigation";
import { MapRC } from "@/app/types";
import useDistrict from "@/app/useDistrict";
import useIntersectionObserver from "@/app/utils/useIntersectionObserver";
import { type ReactNode, type Ref, useRef } from "react";
import Map from "@/app/components/map/DynamicMap";
import { preloadMapWorker } from "@/app/components/map/mapWorker";
import useLinkPostfix from "@/app/utils/useLinkPostfix";
import useOutsideOfficeHours from "@/app/useOutsideOfficeHours";
import { useRouter } from "@/i18n/navigation";
import districtFilter from "@/app/utils/districtFilter";

// Also shown while the search params aren't known yet, to reserve the space of the map.
export function MapFrame({
  ref,
  children,
}: {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}) {
  preloadMapWorker();
  return (
    <div className="body:flex hidden h-full w-full" ref={ref}>
      {children}
    </div>
  );
}

export default function MapClient({ data }: { data: MapRC[] }) {
  const router = useRouter();
  const { value: district } = useDistrict();
  const { value: rawOutsideOfficeHours } = useOutsideOfficeHours();
  const outsideOfficeHours = rawOutsideOfficeHours === "true";
  const filteredData = data
    .filter(districtFilter(district))
    .filter(
      (rc) =>
        !outsideOfficeHours || (outsideOfficeHours && rc.someOutOfOfficeHours),
    );
  const { slug } = useParams<{ slug: string }>();
  const mapRef = useRef(null);
  const isMapVisible = useIntersectionObserver(mapRef, true);
  const linkPostfix = useLinkPostfix();

  return (
    <MapFrame ref={mapRef}>
      {isMapVisible && (
        <Map
          data={filteredData}
          active={slug}
          onSelect={(slug: string) =>
            router.push((slug ? `/cafe/${slug}` : "/") + linkPostfix)
          }
        />
      )}
    </MapFrame>
  );
}
