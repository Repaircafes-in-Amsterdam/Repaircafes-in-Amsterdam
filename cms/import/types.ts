// What the spreadsheet has. The website uses the types of the CMS, see cms/payload-types.ts.
type MultilingualData = { [key: string]: string };
type Links = { [key: string]: string };

/** A Repair Café in data/data/cafes.json */
export type SheetCafe = {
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

/** A festival in data/data/festivals.json */
export type SheetFestival = {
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
