// The accounts of the demo. Everyone can read these, so they should never exist anywhere else.

export const PASSWORD = "demodemo";
export const INVITATION_TOKEN = "demo-invitation";
export const ASSISTANT_KEY = "demo-assistant-key";

/** What someone organises are slugs, see cms/demo/data.ts. */
export const accounts = [
  // First, since the first user always becomes an admin
  { id: "admin", name: "Ada Admin", role: "admin" },
  { id: "manager", name: "Mo Manager", role: "community-manager" },
  {
    id: "organiser",
    name: "Olli Organisator",
    role: "organiser",
    about: "several Repair Cafés and festivals",
    phone: "020 000 0000",
    cafes: [
      "bibliotheek-fictie",
      "de-tweede-kans",
      "atelier-de-proef",
      "het-nieuwe-idee",
    ],
    festivals: [
      "leer-repareren",
      "reparatiemarkt-diemen",
      "buurtfeest-met-bakfietsen",
    ],
  },
  {
    id: "fellow",
    name: "Fenna Fictief",
    role: "organiser",
    about: "shares Bibliotheek Fictie with Olli",
    cafes: ["bibliotheek-fictie"],
  },
  {
    id: "other",
    name: "Sam Voorbeeld",
    role: "organiser",
    about: "only Buurthuis De Schets, nothing of Olli",
    cafes: ["buurthuis-de-schets"],
  },
  {
    id: "feedback",
    name: "Bo Bedenksel",
    role: "organiser",
    about: "only Buurtcentrum Voorbeeld, which was sent back with feedback",
    cafes: ["buurtcentrum-voorbeeld"],
  },
  {
    id: "invited",
    name: "Nova Nieuw",
    role: "organiser",
    about: "invited, still has to choose a password",
    cafes: ["de-draad"],
    invited: true,
  },
  {
    id: "new",
    name: "Noor Begin",
    role: "organiser",
    about: "doesn't organise anything yet",
  },
  {
    id: "assistant",
    name: "Assistent",
    role: "assistant",
    about: "for AI, can't log in",
  },
].map((account) => ({ ...account, email: `${account.id}@example.test` }));
