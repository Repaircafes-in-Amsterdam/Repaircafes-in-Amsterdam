"use client";
import { useMemo, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap } from "@vis.gl/react-maplibre";
import {
  LngLatBounds,
  setWorkerUrl,
  type StyleSpecification,
} from "maplibre-gl";
import { MapRC } from "../../types";
import MapCredits from "./MapCredits";
import MapMarker from "./MapMarker";
import MapZoomControl from "./MapZoomControl";
import classes from "../../utils/classes";
import mapStyle from "./mapStyle.generated.json";
import { MAP_WORKER_URL } from "./mapWorker";

const bakedMapStyle = mapStyle as StyleSpecification;

setWorkerUrl(MAP_WORKER_URL);

export default function Map({
  data,
  active,
  onSelect,
  creditsContainer,
  className,
}: {
  data: MapRC[];
  active?: string;
  onSelect?: (slug: string) => void;
  /** The element to show the map credits in, outside the map itself. */
  creditsContainer: HTMLElement | null;
  className?: string;
}) {
  const bounds = data.reduce(
    (bounds, rc) => bounds.extend([rc.longitude, rc.latitude]),
    new LngLatBounds(),
  );
  const [showMarkerLabels, setShowMarkerLabels] = useState(false);
  // Render north-to-south so southern markers paint on top for the 3D stacking effect.
  const sortedData = useMemo(
    () => data.slice().sort((a, b) => b.latitude - a.latitude),
    [data],
  );

  return (
    <div
      className={classes(
        // Isolated, so the z-indexes of markers and controls never place them above things outside the map.
        "relative isolate flex h-full w-full flex-col",
        className,
      )}
    >
      <MapLibreMap
        id="map-container"
        initialViewState={{ bounds, fitBoundsOptions: { padding: 40 } }}
        mapStyle={bakedMapStyle}
        // Shown by MapCredits instead
        attributionControl={false}
        dragRotate={false}
        touchPitch={false}
        pitchWithRotate={false}
        touchZoomRotate={true}
        // Eliminate tile cross-fade rendering loops on initial load.
        fadeDuration={0}
        onLoad={(event) => {
          const map = event.target;

          // Keep pinch-zoom but disable the two-finger twist gesture that rotates the map.
          map.touchZoomRotate.disableRotation();
          map.keyboard.disableRotation();
        }}
        onZoom={(event) => setShowMarkerLabels(() => event.viewState.zoom > 13)}
        onClick={() => onSelect && onSelect("")}
      >
        {sortedData.map((rc) => (
          <MapMarker
            key={rc.slug}
            position={[rc.latitude, rc.longitude]}
            onClick={() => onSelect && onSelect(rc.slug)}
            active={rc.slug === active}
            label={rc.name}
            slug={rc.slug}
            showLabel={showMarkerLabels}
          />
        ))}
        <MapZoomControl />
        {creditsContainer && <MapCredits container={creditsContainer} />}
      </MapLibreMap>
    </div>
  );
}
