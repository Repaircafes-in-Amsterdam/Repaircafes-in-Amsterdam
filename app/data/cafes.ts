import "server-only";
import data from "@/data/data/cafes.json";
import { RC } from "@/app/types";

// Async, so that the JSON file can be replaced by a database without changing the callers.
export async function getCafes(): Promise<RC[]> {
  return data as RC[];
}

export async function getCafe(slug: string): Promise<RC | undefined> {
  const cafes = await getCafes();
  return cafes.find((rc) => rc.slug === slug);
}
