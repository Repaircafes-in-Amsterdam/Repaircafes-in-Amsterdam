// Made-up Repair Cafés, which the website shows when there's no database: in the browser tests, on
// preview deployments and for contributors. Never put real contact details here.
import getNow from "@/app/utils/getNow";
import type { Cafe } from "../payload-types";

type TranslatedField = "closedText" | "doRepair" | "dontRepair" | "moreInfo";

type SampleCafe = Omit<
  Cafe,
  | TranslatedField
  | "id"
  | "extraDates"
  | "city"
  | "internal"
  | "createdAt"
  | "updatedAt"
> & {
  /** Amsterdam by default */
  city?: string;
  /** Extra dates, in days from today */
  extraDays?: number[];
} & { [Field in TranslatedField]?: { nl: string; en: string } };

/** Every year, from and until a day like 07-01 */
const everyYear = (from: string, until: string) => [
  {
    from: `2026-${from}T12:00:00.000Z`,
    until: `2026-${until}T12:00:00.000Z`,
    yearly: true,
  },
];

const appliancesAndMore = {
  nl: "Kleding, elektrische apparaten, fietsen en klein meubilair",
  en: "Clothes, electrical appliances, bikes and small furniture",
};
const largeAppliances = {
  nl: "Magnetrons en andere grote apparaten",
  en: "Microwaves and other large appliances",
};

// Sorted by name, like the real ones
const cafes: SampleCafe[] = [
  {
    name: "Atelier De Proef",
    slug: "atelier-de-proef",
    address: "Proefstraat 12",
    district: "West",
    latitude: 52.3731,
    longitude: 4.8652,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=MO", startTime: "13:30", endTime: "16:00" },
    ],
    closedText: { nl: "Schoolvakanties", en: "School holidays" },
    closedDuring: {
      autumnHolidays: true,
      christmasHolidays: true,
      springHolidays: true,
      mayHolidays: true,
      summerHolidays: true,
    },
    email: "atelier@example.org",
    website: "https://example.org/atelier-de-proef",
    orgPage: "https://example.org/repaircafe-atelier-de-proef",
    doRepair: appliancesAndMore,
    dontRepair: largeAppliances,
  },
  {
    name: "Bibliotheek Fictie",
    slug: "bibliotheek-fictie",
    address: "Boekenplein 5",
    district: "Centrum",
    latitude: 52.3702,
    longitude: 4.8995,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "10:00", endTime: "12:00" },
      { rrule: "FREQ=WEEKLY;BYDAY=SA", startTime: "14:00", endTime: "16:00" },
    ],
    closedText: {
      nl: "Kerstvakantie en zomervakantie",
      en: "Christmas and summer holidays",
    },
    closedDuring: { christmasHolidays: true, summerHolidays: true },
    email: "bibliotheek@example.org",
    website: "https://example.org/bibliotheek-fictie",
    instagram: "https://example.org/instagram/bibliotheek-fictie",
    facebook: "https://example.org/facebook/bibliotheek-fictie",
    doRepair: appliancesAndMore,
    moreInfo: {
      nl: "Kom op tijd, want het is vaak druk.\n\nKoffie en thee staan klaar.",
      en: "Come early, since it's often busy.\n\nCoffee and tea are provided.",
    },
  },
  {
    name: "Buurtcentrum Voorbeeld",
    slug: "buurtcentrum-voorbeeld",
    address: "Voorbeeldlaan 101",
    district: "Zuidoost",
    latitude: 52.3148,
    longitude: 4.9562,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=WE", startTime: "10:00", endTime: "13:00" },
    ],
    email: "voorbeeld@example.org",
    doRepair: appliancesAndMore,
  },
  {
    name: "Buurthuis De Schets",
    slug: "buurthuis-de-schets",
    address: "Schetspad 8",
    district: "Noord",
    latitude: 52.3968,
    longitude: 4.9402,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TH", startTime: "10:30", endTime: "12:30" },
    ],
    closedText: { nl: "Juli en augustus", en: "July and August" },
    closedPeriods: everyYear("07-01", "08-31"),
    website: "https://example.org/de-schets",
    doRepair: appliancesAndMore,
    dontRepair: largeAppliances,
  },
  {
    name: "De Avondploeg",
    slug: "de-avondploeg",
    address: "Maneschijnkade 24",
    district: "Noord",
    latitude: 52.4009,
    longitude: 4.9168,
    verified: true,
    openingTimes: [
      {
        rrule: "FREQ=MONTHLY;BYDAY=1WE,3WE",
        startTime: "18:30",
        endTime: "21:00",
      },
    ],
    website: "https://example.org/avondploeg",
    instagram: "https://example.org/instagram/avondploeg",
    moreInfo: {
      nl: "Alleen op afspraak, via de website.",
      en: "By appointment only, through the website.",
    },
  },
  {
    name: "De Draad",
    slug: "de-draad",
    address: "Naaldstraat 33",
    district: "Oost",
    latitude: 52.3611,
    longitude: 4.9331,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=FR", startTime: "13:00", endTime: "16:00" },
    ],
    closedText: {
      nl: "Feestdagen en ramadan",
      en: "Public holidays and Ramadan",
    },
    closedDuring: { ramadan: true },
    email: "draad@example.org",
    doRepair: {
      nl: "Alleen kleding en textiel",
      en: "Only clothes and textiles",
    },
  },
  {
    name: "De Losse Schroef",
    slug: "de-losse-schroef",
    address: "Moersleutelweg 7",
    district: "Nieuw-West",
    latitude: 52.3639,
    longitude: 4.8078,
    verified: false,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=TU", startTime: "13:00", endTime: "15:30" },
    ],
    doRepair: appliancesAndMore,
  },
  {
    name: "De Tweede Kans",
    slug: "de-tweede-kans",
    address: "Kansplein 19",
    district: "Zuid",
    latitude: 52.3489,
    longitude: 4.8867,
    verified: true,
    openingTimes: [
      {
        rrule: "FREQ=MONTHLY;BYDAY=1SA,3SA",
        startTime: "11:00",
        endTime: "15:00",
      },
    ],
    extraDays: [26],
    website: "https://example.org/tweede-kans",
    orgPage: "https://example.org/repaircafe-tweede-kans",
    facebook: "https://example.org/facebook/tweede-kans",
    doRepair: appliancesAndMore,
    dontRepair: largeAppliances,
  },
  {
    name: "Dorpshuis Diemen",
    slug: "dorpshuis-diemen",
    address: "Voorbeeldhof 2",
    postcode: "1111 AA",
    city: "Diemen",
    district: "Diemen",
    latitude: 52.3394,
    longitude: 4.9617,
    verified: true,
    openingTimes: [
      {
        rrule: "FREQ=MONTHLY;BYDAY=2TH,-1TH",
        startTime: "13:30",
        endTime: "16:30",
      },
    ],
    email: "dorpshuis@example.org",
    doRepair: appliancesAndMore,
  },
  {
    name: "Fietsenmakers Zonder Grenzen",
    slug: "fietsenmakers-zonder-grenzen",
    address: "Trapperkade 88",
    district: "Oost",
    latitude: 52.3672,
    longitude: 4.9508,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=SA", startTime: "10:00", endTime: "14:00" },
    ],
    website: "https://example.org/fietsenmakers",
    doRepair: { nl: "Fietsen", en: "Bikes" },
    dontRepair: { nl: "Elektrische fietsen", en: "E-bikes" },
  },
  {
    name: "Huis van de Test",
    slug: "huis-van-de-test",
    address: "Testlaan 60",
    district: "Zuid",
    latitude: 52.3435,
    longitude: 4.8612,
    verified: true,
    openingTimes: [
      {
        rrule: "FREQ=WEEKLY;BYDAY=MO,TH",
        startTime: "14:00",
        endTime: "16:00",
      },
    ],
    closedText: { nl: "Zomervakantie", en: "Summer holidays" },
    closedDuring: { summerHolidays: true },
    doRepair: appliancesAndMore,
  },
  {
    name: "Kringloop Het Model",
    slug: "kringloop-het-model",
    address: "Modelstraat 41",
    district: "Nieuw-West",
    latitude: 52.3782,
    longitude: 4.8265,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=FR", startTime: "10:00", endTime: "12:00" },
    ],
    orgPage: "https://example.org/repaircafe-het-model",
    doRepair: appliancesAndMore,
    dontRepair: largeAppliances,
  },
  {
    name: "Vestinghuis Weesp",
    slug: "vestinghuis-weesp",
    address: "Oefenwal 3",
    city: "Weesp",
    district: "Weesp",
    latitude: 52.3075,
    longitude: 5.0418,
    verified: false,
    openingTimes: [
      {
        rrule: "FREQ=MONTHLY;BYDAY=-1SA",
        startTime: "13:00",
        endTime: "16:00",
      },
    ],
    email: "vestinghuis@example.org",
  },
  {
    name: "Werkplaats Zuidoost",
    slug: "werkplaats-zuidoost",
    address: "Hamerdreef 15",
    district: "Zuidoost",
    latitude: 52.3021,
    longitude: 4.9741,
    verified: true,
    openingTimes: [
      { rrule: "FREQ=WEEKLY;BYDAY=WE", startTime: "17:00", endTime: "19:30" },
    ],
    closedText: { nl: "December", en: "December" },
    closedPeriods: everyYear("12-01", "12-31"),
    website: "https://example.org/werkplaats-zuidoost",
    doRepair: appliancesAndMore,
  },
];

export function getSampleCafes(locale: "nl" | "en"): Cafe[] {
  const today = getNow().toPlainDate();
  // Any moment will do
  const createdAt = "2026-01-01T12:00:00.000Z";
  return cafes.map(
    (
      { extraDays, closedText, doRepair, dontRepair, moreInfo, ...cafe },
      index,
    ) => ({
      city: "Amsterdam",
      ...cafe,
      id: index + 1,
      extraDates: extraDays?.map((days) => ({
        date: `${today.add({ days })}T12:00:00.000Z`,
      })),
      closedText: closedText?.[locale],
      doRepair: doRepair?.[locale],
      dontRepair: dontRepair?.[locale],
      moreInfo: moreInfo?.[locale],
      _status: "published",
      createdAt,
      updatedAt: createdAt,
    }),
  );
}
