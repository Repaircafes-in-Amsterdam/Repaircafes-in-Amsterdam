import type { Cafe } from "@/cms/payload-types";

export default function createTestCafe(options: Partial<Cafe> = {}): Cafe {
  return {
    id: 1,
    name: "test",
    slug: "test",
    address: "Main street 1",
    city: "Amsterdam",
    district: "Centrum",
    latitude: 52.37,
    longitude: 4.88,
    openingTimes: [],
    verified: true,
    createdAt: "2025-01-01T12:00:00.000Z",
    updatedAt: "2025-01-01T12:00:00.000Z",
    ...options,
  };
}
