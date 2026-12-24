import { getCafes } from "@/app/data/cafes";
import { MapRC } from "@/app/types";
import hasOutOfOfficeHours from "./hasOutOfOfficeHours";

export default async function getMapData(locale: string): Promise<MapRC[]> {
  const cafes = await getCafes(locale);
  return cafes.map((rc) => ({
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
