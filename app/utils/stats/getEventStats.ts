import type { Event } from "@/app/types";

type EventTimes = Pick<
  Event,
  "slug" | "festival" | "date" | "startTime" | "endTime"
>;

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export default function getEventStats(events: EventTimes[]) {
  const minutes = events.reduce(
    (sum, { startTime, endTime }) =>
      sum + toMinutes(endTime) - toMinutes(startTime),
    0,
  );

  // A Repair Café that opens twice on a day counts once, festivals aren't Repair Cafés
  const cafesByDay = new Map<string, Set<string>>();
  for (const { slug, festival, date } of events) {
    const day = date.slice(0, 10);
    const cafes = cafesByDay.get(day) ?? new Set();
    if (!festival) cafes.add(slug);
    cafesByDay.set(day, cafes);
  }

  return {
    numHours: minutes / 60,
    numDaysWithEvents: cafesByDay.size,
    maxCafesPerDay: Math.max(
      0,
      ...[...cafesByDay.values()].map(({ size }) => size),
    ),
  };
}
