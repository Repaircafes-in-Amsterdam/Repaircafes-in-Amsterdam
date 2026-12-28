import { Festival } from "@/cms/payload-types";

export default function createTestFestival(
  options: Partial<Festival> = {},
): Festival {
  return {
    id: 1,
    name: "Festival",
    slug: "festival",
    district: "Centrum",
    location: "Square",
    address: "Main street 1",
    city: "Amsterdam",
    dates: [{ date: "2025-02-08T12:00:00.000Z" }],
    startTime: "10:00",
    endTime: "16:00",
    link: "https://example.com",
    description: "",
    createdAt: "2025-01-01T12:00:00.000Z",
    updatedAt: "2025-01-01T12:00:00.000Z",
    ...options,
  };
}
