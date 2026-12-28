import { DISTRICTS } from "@/app/constants";
import { findRRuleProblem } from "../fields/rrule";
import type { Cafe } from "../payload-types";
import convertSchedule from "./convertSchedule";

/** A row of the Data sheet, by the names of its columns. */
export type CafeRow = Record<string, string | undefined>;

// The header of this column is a link to an explanation of the rules
const RRULE_HEADER = "https://medium.com/";

const CITIES: Record<string, string> = {
  Diemen: "Diemen",
  Duivendrecht: "Duivendrecht",
  Weesp: "Weesp",
};

/**
 * Turns a row of the spreadsheet into a Repair Café for the CMS, with the texts per language. The
 * slug and coordinates aren't in that sheet.
 */
export default function convertCafe(row: CafeRow) {
  const get = (column: string) => row[column]?.trim() ?? "";
  const getLines = (column: string) =>
    get(column)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  // 9:30 becomes 09:30
  const getTimes = (column: string) =>
    getLines(column).map((time) => time.padStart(5, "0"));
  const getContact = (columns: string[]) =>
    columns.map(get).filter(Boolean).join("\n");
  const getTexts = (prefix: string) => ({
    closedText: get(`${prefix}Wanneer gesloten`),
    doRepair: get(`${prefix}Wat repareren jullie?`),
    dontRepair: get(`${prefix}Wat repareren jullie niet?`),
    moreInfo: get(`${prefix}Meer informatie`),
  });

  const rruleColumn =
    Object.keys(row).find((column) => column.startsWith(RRULE_HEADER)) ?? "";
  const rrule = getLines(rruleColumn);
  const { openingTimes, ...closures } = convertSchedule({
    rrule,
    startTime: getTimes("Starttijd"),
    endTime: getTimes("Eindtijd"),
    closed: { nl: get("Wanneer gesloten") },
    closedRanges: getLines("Gesloten periodes"),
    exceptions: getLines("Uitzonderingen"),
  });

  const sheetDistrict = get("Stadsdeel");
  const district = DISTRICTS.find(
    (name) => name === sheetDistrict,
  ) as Cafe["district"];
  const notes = [
    get("Notes"),
    get("Has flyers") === "TRUE" ? "Has flyers" : "",
  ];
  const contacts = [
    getContact(["Contactpersoon 1", "e-mail", "Telefoonnr"]),
    getContact(["Contactpersoon 2", "E-mailadres 2", "Telefoonnr 2"]),
  ];

  return {
    isPublished: get("On website") === "TRUE",
    // Rules the CMS can't handle, those have to be entered by hand
    skippedRules: rrule.filter(findRRuleProblem),
    data: {
      name: get("Naam Repair Café"),
      address: get("Adres"),
      postcode: get("Postcode"),
      city: CITIES[sheetDistrict] ?? "Amsterdam",
      district,
      email: get("Publieke email") || null,
      website: get("Website"),
      orgPage: get("org page"),
      instagram: get("Instagram"),
      facebook: get("Facebook"),
      verified: get("Verified") === "TRUE",
      openingTimes: openingTimes.filter(
        ({ rrule }) => !findRRuleProblem(rrule),
      ),
      ...closures,
      internal: {
        requests: get("Hulp"),
        notes: notes.filter(Boolean).join("\n\n"),
        contact: contacts.filter(Boolean).join("\n\n"),
      },
    },
    texts: { nl: getTexts(""), en: getTexts("en:") },
  };
}
