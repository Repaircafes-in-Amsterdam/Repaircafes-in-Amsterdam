import { readFileSync } from "node:fs";
import type { Festival, RC } from "../app/types";

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

export const cafes = readJson<RC[]>("../data/data/cafes.json");
export const festivals = readJson<Festival[]>("../data/data/festivals.json");

/** The cafes as shown on the map (see app/utils/getMapData.ts). */
export const mapData = cafes.map(({ slug, name, district }) => ({
  slug,
  name,
  district,
}));
