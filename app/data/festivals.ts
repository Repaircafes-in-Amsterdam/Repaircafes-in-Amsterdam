import "server-only";
import data from "@/data/data/festivals.json";
import { Festival } from "@/app/types";

// Async, so that the JSON file can be replaced by a database without changing the callers.
export async function getFestivals(): Promise<Festival[]> {
  return data as Festival[];
}

export async function getFestival(slug: string): Promise<Festival | undefined> {
  const festivals = await getFestivals();
  return festivals.find((festival) => festival.slug === slug);
}
