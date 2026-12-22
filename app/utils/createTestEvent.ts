import { Event } from "@/app/types";
import getDateString from "./getDateString";

export default function createTestEvent(options: Partial<Event>): Event {
  const date = options.date ?? "2025-01-01T00:00:00+01:00";
  const day = Temporal.PlainDate.from(date);
  return {
    name: "Test",
    slug: "test",
    district: "",
    verified: true,
    festival: false,
    date,
    dayOfWeek: day.dayOfWeek,
    dateString: getDateString(day, "nl"),
    startTime: "0:00",
    endTime: "23:00",
    ...options,
  };
}
