export const roles = [
  { value: "admin", label: { nl: "Beheerder", en: "Admin" } },
  {
    value: "community-manager",
    label: { nl: "Communitymanager", en: "Community manager" },
  },
  // Only for their own Repair Cafés and festivals, see cms/fields/organisers.ts
  { value: "organiser", label: { nl: "Organisator", en: "Organiser" } },
  // For AI, see docs/cms-assistant.md
  { value: "assistant", label: { nl: "Assistent", en: "Assistant" } },
] as const;

export type Role = (typeof roles)[number]["value"];

export const DEFAULT_ROLE: Role = "community-manager";
