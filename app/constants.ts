export const BASE_URL = "https://repaircafe.amsterdam/";
export const TIME_ZONE = "Europe/Amsterdam";
export const LOCALES = ["nl", "en"];

// In the order of the district filter. They're names, so the same in every language.
export const DISTRICTS = [
  "Centrum",
  "Nieuw-West",
  "Noord",
  "Oost",
  "West",
  "Zuid",
  "Zuidoost",
  "Diemen",
  "Weesp",
];

// Has the address of the page that's open, only while previewing drafts. See proxy.ts.
export const PATH_HEADER = "x-preview-path";
