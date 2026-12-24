// `server-only` makes the build fail when a client component imports this, see ./recurrenceRules.
import "server-only";

export { getOccurrences, getRuleWeekdays } from "./recurrenceRules";
