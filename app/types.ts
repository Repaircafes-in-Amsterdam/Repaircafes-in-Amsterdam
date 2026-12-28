import type { Cafe } from "@/cms/payload-types";

export type EventRC = Pick<Cafe, "name" | "slug" | "district" | "verified">;

export type Event = {
  name: string;
  slug: string;
  district: string;
  verified: boolean;
  festival: boolean;
  date: string; // Start in Amsterdam, like 2026-12-22T14:00:00+01:00. A string, since React can't send Temporal objects to the browser
  dayOfWeek: number; // From 1 (Monday) to 7 (Sunday)
  dateString: string;
  startTime: string;
  endTime: string;
  closedCause?: string;
  exceptionCause?: string;
};

export type EventGroup = {
  dateString: string;
  events: Event[];
};

export type MapRC = Pick<
  Cafe,
  | "slug"
  | "name"
  | "latitude"
  | "longitude"
  | "openingTimes"
  | "address"
  | "city"
  | "verified"
  | "district"
> & { someOutOfOfficeHours: boolean };

// The part of a cafe needed to describe its opening times, both Cafe and MapRC have it
export type OpeningTimesRC = Pick<Cafe, "openingTimes">;

export type Holiday = {
  name?: string;
  startDate: string;
  endDate: string;
};
