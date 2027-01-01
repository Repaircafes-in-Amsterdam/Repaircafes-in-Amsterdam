// How the demo differs from cms/sample-data, by slug. Everything else is published as it is there.
// Never put real contact details here.
import type { Cafe, Festival } from "../payload-types";
import type { OrganisedCollection } from "../pagePaths";
import type { DemoState } from "./states";

type Texts<Field extends string> = {
  [Key in Field]?: { nl: string; en: string };
};

type Change<Doc, Field extends string> = {
  state: DemoState;
  /** Instead of what's in the sample data. For "changed" it's only in the draft. */
  data?: Partial<Doc>;
  texts?: Texts<Field>;
};

export const cafeChanges: Record<
  string,
  Change<Cafe, "closedText" | "doRepair" | "dontRepair" | "moreInfo">
> = {
  "de-tweede-kans": {
    state: "changed",
    data: {
      openingTimes: [
        { rrule: "FREQ=WEEKLY;BYDAY=TH", startTime: "19:00", endTime: "21:30" },
      ],
    },
    texts: {
      moreInfo: {
        nl: "Vanaf volgende maand op donderdagavond.",
        en: "On Thursday evenings from next month.",
      },
    },
  },
  "atelier-de-proef": { state: "draft" },
  "kringloop-het-model": { state: "draft" },
};

export const festivalChanges: Record<
  string,
  Change<Festival, "description">
> = {
  "reparatiemarkt-diemen": { state: "draft" },
  "speelgoed-ruil-en-repareer-festival": {
    state: "changed",
    data: { startTime: "12:00", endTime: "17:00" },
  },
};

/** A draft that's far from finished, so it can't be published yet. */
export const unfinishedCafe = {
  name: "Het Nieuwe Idee",
  slug: "het-nieuwe-idee",
  city: "Amsterdam",
  doRepair: "Dat weten we nog niet",
};

export const internal = (name: string): Cafe["internal"] => ({
  requests: `Verzonnen hulpvraag: ${name} zoekt nog iemand die naaimachines kan repareren.`,
  notes: `Verzonnen notitie: gebeld met ${name}, ze sturen nog een nieuwe foto.`,
  contact: "Verzonnen contactpersoon: Robin Bedacht, robin@example.test",
});

/** What organisers submitted, with the id of their account. A message sends it back. */
export const approvals: {
  account: string;
  collection: OrganisedCollection;
  slug: string;
  data?: Partial<Cafe>;
  message?: string;
}[] = [
  {
    account: "organiser",
    collection: "cafes",
    slug: "de-tweede-kans",
    message:
      "Klopt de donderdagavond? Op jullie eigen website staat nog de zaterdagmiddag.",
  },
  { account: "organiser", collection: "cafes", slug: "atelier-de-proef" },
  {
    account: "organiser",
    collection: "festivals",
    slug: "reparatiemarkt-diemen",
  },
  {
    account: "other",
    collection: "cafes",
    slug: "buurthuis-de-schets",
    data: { email: "schets@example.org" },
  },
  {
    account: "feedback",
    collection: "cafes",
    slug: "buurtcentrum-voorbeeld",
    data: { email: "buurtcentrum@example.org" },
    message:
      "Bedankt! Kun je bij 'Meer informatie' nog zetten of bezoekers zich moeten aanmelden?",
  },
];
