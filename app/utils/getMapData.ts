import { getCafes } from "@/app/data/cafes";
import { MapRC } from "@/app/types";
import hasOutOfOfficeHours from "./hasOutOfOfficeHours";

export default async function getMapData(): Promise<MapRC[]> {
  const cafes = await getCafes();
  return cafes.map((rc) => ({
    slug: rc.slug,
    coordinate: rc.coordinate,
    name: rc.name,
    rrule: rc.rrule,
    startTime: rc.startTime,
    endTime: rc.endTime,
    address: rc.address,
    verified: rc.verified,
    district: rc.district,
    someOutOfOfficeHours: hasOutOfOfficeHours(rc),
  }));
}
