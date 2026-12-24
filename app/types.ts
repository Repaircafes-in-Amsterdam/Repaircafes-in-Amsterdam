export type MultilingualData = {
  [key: string]: string;
};

export type Links = {
  [key: string]: string;
};

export type RC = {
  name: string;
  slug: string;
  rrule: string[];
  startTime: string[];
  endTime: string[];
  closed: MultilingualData;
  closedRanges: string[];
  exceptions: string[];
  address: string;
  district: string;
  doRepair: MultilingualData;
  dontRepair: MultilingualData;
  moreInfo: MultilingualData;
  coordinate: number[];
  email: string;
  links?: Links;
  socials?: Links;
  verified: boolean;
};

// What the public API returns
export type ApiCafe = RC & { open: MultilingualData };

export type Festival = {
  name: string;
  slug: string;
  district: string;
  location: string;
  address: string;
  dates: string[];
  startTime: string;
  endTime: string;
  link: string;
  description: MultilingualData;
};

export type EventRC = {
  name: string;
  slug: string;
  district: string;
  verified: boolean;
};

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

export type MapRC = {
  slug: string;
  coordinate: number[];
  name: string;
  rrule: string[];
  startTime: string[];
  endTime: string[];
  address: string;
  verified: boolean;
  district: string;
  someOutOfOfficeHours: boolean;
};

// The part of a cafe needed to describe its opening times, both RC and MapRC have it
export type OpeningTimesRC = Pick<RC, "rrule" | "startTime" | "endTime">;

export type Holiday = {
  name?: string;
  startDate: string;
  endDate: string;
};
