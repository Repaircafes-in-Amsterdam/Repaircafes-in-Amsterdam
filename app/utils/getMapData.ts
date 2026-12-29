import { getCafes } from "@/app/data/cafes";
import { MapRC } from "@/app/types";
import hasOutOfOfficeHours from "./hasOutOfOfficeHours";

export default async function getMapData(locale: string): Promise<MapRC[]> {
  const cafes = await getCafes(locale);
  // A preview can miss its coordinates
  const onMap = cafes.filter(
    ({ latitude, longitude }) =>
      typeof latitude === "number" && typeof longitude === "number",
  );
  return onMap.map((rc) => ({
    slug: rc.slug,
    latitude: rc.latitude,
    longitude: rc.longitude,
    name: rc.name,
    openingTimes: rc.openingTimes.map(({ rrule, startTime, endTime }) => ({
      rrule,
      startTime,
      endTime,
    })),
    address: rc.address,
    city: rc.city,
    verified: rc.verified,
    district: rc.district,
    someOutOfOfficeHours: hasOutOfOfficeHours(rc),
  }));
}
