import { useMap } from "@vis.gl/react-maplibre";
import { useTranslations } from "next-intl";
import Plus from "@/app/icons/Plus.svg?react";
import Minus from "@/app/icons/Minus.svg?react";

export default function MapZoomControl() {
  const { current: map } = useMap();
  const t = useTranslations("map");
  return (
    <div className="absolute top-3 right-3 z-10 flex flex-col bg-white">
      <button
        type="button"
        className="border-blue block cursor-pointer border-2 p-1"
        onClick={() => map?.zoomIn({ duration: 300 })}
        aria-label={t("zoom-in")}
        title={t("zoom-in")}
      >
        <Plus aria-hidden="true" />
      </button>
      <button
        type="button"
        className="border-blue block cursor-pointer border-2 border-t-0 p-1"
        onClick={() => map?.zoomOut({ duration: 300 })}
        aria-label={t("zoom-out")}
        title={t("zoom-out")}
      >
        <Minus aria-hidden="true" />
      </button>
    </div>
  );
}
