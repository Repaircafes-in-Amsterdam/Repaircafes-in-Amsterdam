// Made-up festivals, which the website shows when there's no database: in the browser tests, on preview
// deployments and for contributors. Never put real contact details here.
import getNow from "@/app/utils/getNow";
import type { Festival } from "../payload-types";

type SampleFestival = Omit<
  Festival,
  "id" | "dates" | "description" | "createdAt" | "updatedAt"
> & {
  /** Days from today, so there's always something in the agenda */
  days: number[];
  description: { nl: string; en: string };
};

const festivals: SampleFestival[] = [
  {
    name: "Speelgoed Ruil & Repareer festival",
    slug: "speelgoed-ruil-en-repareer-festival",
    location: "De Voorbeeldhal",
    address: "Voorbeeldstraat 47",
    city: "Amsterdam",
    district: "West",
    days: [12],
    startTime: "11:00",
    endTime: "15:00",
    link: "https://example.org/speelgoed",
    description: {
      nl: "Een dag lang speelgoed en kinderkleding ruilen. Neem mee wat je niet meer gebruikt en zoek iets anders uit (maximaal 5 stuks per persoon).\n\nReparateurs van verschillende Repair Cafés kijken kapot speelgoed na en repareren het als dat kan.",
      en: "A whole day of swapping toys and children's clothing. Bring what you no longer use and pick something else (at most 5 items per person).\n\nRepairers from several Repair Cafés will check broken toys and fix them if possible.",
    },
  },
  {
    name: "Buurtfeest met bakfietsen",
    slug: "buurtfeest-met-bakfietsen",
    location: "Het Testplein",
    address: "Testplein 1-3",
    city: "Amsterdam",
    district: "Oost",
    days: [-50],
    startTime: "11:00",
    endTime: "15:00",
    description: {
      nl: "Initiatieven uit de buurt komen met de bakfiets naar het plein om zich voor te stellen. Alles is gratis.\n\nHeb je een broodrooster, lamp of stofzuiger die niet meer werkt? Neem hem mee, dan repareren we hem samen.",
      en: "Local initiatives come to the square by cargo bike to introduce themselves. Everything is free.\n\nDo you have a toaster, lamp or vacuum cleaner that no longer works? Bring it along and we'll fix it together.",
    },
  },
  {
    name: "Leer repareren",
    slug: "leer-repareren",
    location: "Buurthuis Het Voorbeeld",
    address: "Voorbeeldkade 369",
    city: "Amsterdam",
    district: "Noord",
    days: [3, 24, 52, 80],
    startTime: "18:30",
    endTime: "21:00",
    link: "https://example.org/leer-repareren",
    description: {
      nl: "Repareren kun je leren! Neem een kapot apparaat of kledingstuk mee, dan laten we je zien hoe je het zelf repareert. Van een gat in je trui tot een kapotte broodrooster.\n\nErvaring is niet nodig, gereedschap en naaimachines zijn er.",
      en: "Anyone can learn to repair! Bring a broken appliance or piece of clothing and we'll show you how to fix it yourself. From a hole in your sweater to a broken toaster.\n\nNo experience needed, tools and sewing machines are available.",
    },
  },
  {
    name: "Reparatiemarkt Diemen",
    slug: "reparatiemarkt-diemen",
    location: "De Proefzaal",
    address: "Proefweg 62",
    postcode: "1111 AA",
    city: "Diemen",
    district: "Diemen",
    days: [17, 18],
    startTime: "10:00",
    endTime: "17:00",
    link: "https://example.org/reparatiemarkt",
    description: {
      nl: "Twee dagen vol reparaties: fietsen, textiel en elektronica. Met workshops voor kinderen en livemuziek.",
      en: "Two days full of repairs: bikes, textiles and electronics. With workshops for children and live music.",
    },
  },
];

export function getSampleFestivals(locale: "nl" | "en"): Festival[] {
  const today = getNow().toPlainDate();
  // Any moment will do
  const createdAt = "2026-01-01T12:00:00.000Z";
  return festivals.map(({ days, description, ...festival }, index) => ({
    ...festival,
    id: index + 1,
    dates: days.map((days) => ({
      date: `${today.add({ days })}T12:00:00.000Z`,
    })),
    description: description[locale],
    _status: "published",
    createdAt,
    updatedAt: createdAt,
  }));
}
