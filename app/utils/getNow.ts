import { TIME_ZONE } from "@/app/constants";

// Tests can fix "now" with E2E_NOW, so the agenda is the same on every run.
export default function getNow(): Temporal.ZonedDateTime {
  const now = process.env.E2E_NOW
    ? Temporal.Instant.from(process.env.E2E_NOW)
    : Temporal.Now.instant();
  return now.toZonedDateTimeISO(TIME_ZONE);
}
