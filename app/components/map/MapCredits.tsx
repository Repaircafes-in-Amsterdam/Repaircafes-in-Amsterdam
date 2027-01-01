import { useEffect } from "react";
import { AttributionControl } from "maplibre-gl";
import { useMap } from "@vis.gl/react-maplibre";

/**
 * Shows the credits of the map sources in the given element. MapLibre itself can only place them in
 * a corner of the map, where other things can't be stacked below them.
 */
export default function MapCredits({ container }: { container: HTMLElement }) {
  const { current: mapRef } = useMap();
  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;
    const control = new AttributionControl({ compact: false });
    container.append(control.onAdd(map));
    return () => control.onRemove();
  }, [mapRef, container]);
  return null;
}
