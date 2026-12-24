import { readFileSync } from "node:fs";
import type { RC } from "../app/types";
import { getSampleFestivals } from "../cms/sample-data/festivals";

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

export const cafes = readJson<RC[]>("../data/data/cafes.json");
// The tests run without a database, so the website shows these
export const festivals = getSampleFestivals("nl");

/** The cafes as shown on the map (see app/utils/getMapData.ts). */
export const mapData = cafes.map(({ slug, name, district }) => ({
  slug,
  name,
  district,
}));
