export const roles = [
  { value: "admin", label: { nl: "Beheerder", en: "Admin" } },
  {
    value: "community-manager",
    label: { nl: "Communitymanager", en: "Community manager" },
  },
  // For AI, see docs/cms-assistant.md
  { value: "assistant", label: { nl: "Assistent", en: "Assistant" } },
] as const;

export type Role = (typeof roles)[number]["value"];

export const DEFAULT_ROLE: Role = "community-manager";
