"use client";
import X from "@/app/icons/X.svg?react";
import useActive from "./useActive";
import { MapRC } from "@/app/types";
import { getShortAddress } from "@/app/utils/getAddress";
import Header from "@/app/components/Header";
import ChevronRight from "@/app/icons/ChevronRight.svg?react";
import { Link } from "@/i18n/navigation";
import DetailsSection from "@/app/components/DetailsSection";
import OpeningTimes from "@/app/components/OpeningTimes";
import Unconfirmed from "@/app/components/Unconfirmed";
import { useTranslations } from "next-intl";

export default function MapPanel({
  active,
  onClose,
}: {
  active: MapRC;
  onClose: () => void;
}) {
  const t = useTranslations("map");
  return (
    <div
      data-testid="map-panel"
      className="border-blue flex flex-col gap-2 border-t-2 bg-white p-3"
    >
      <div className="flex items-start justify-between gap-3">
        <Header className="text-lg">{active.name}</Header>
        <button onClick={onClose} aria-label={t("close")}>
          <X title={t("close")} />
        </button>
      </div>
      {!active.verified && <Unconfirmed className="-mx-3" />}
      <DetailsSection title={t("address")}>
        {getShortAddress(active)}
      </DetailsSection>
      <DetailsSection title={t("open")}>
        <OpeningTimes rc={active} />
      </DetailsSection>
      <Link href={`/cafe/${active.slug}`} className="flex gap-1">
        <ChevronRight aria-hidden />
        {t("more-info")}
      </Link>
    </div>
  );
}
