import { type FoundAddress, simplify } from "./address";
import type { FoundCafe } from "./repairCafeOrg";

/** The fields that can be filled in, by name. */
export type Values = Partial<Record<string, unknown>>;

export type Difference = {
  field: "address" | "email" | "website";
  /** What was found, to show */
  text: string;
  values: Values;
};

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "";

/** Only what was found, so nothing gets emptied. */
export const withoutEmpty = (values: Values): Values =>
  Object.fromEntries(
    Object.entries(values).filter(([, value]) => !isEmpty(value)),
  );

export const formatAddress = ({ address, postcode, city }: FoundAddress) =>
  `${address}, ${[postcode, city].filter(Boolean).join(" ")}`;

const isSameText = (a: unknown, b: unknown) =>
  simplify(String(a)) === simplify(String(b));

/**
 * What to fill in from repaircafe.org. That can be outdated, so it never replaces what someone filled
 * in before: those are the differences, to choose from.
 */
export function applyFound(
  current: Values,
  { address, email, website }: FoundCafe,
): { fill: Values; differences: Difference[] } {
  const fill: Values = {};
  const differences: Difference[] = [];

  if (address) {
    const values = withoutEmpty(address);
    if (isEmpty(current.address)) Object.assign(fill, values);
    else if (
      isSameText(current.address, address.address) &&
      isSameText(current.city, address.city)
    ) {
      for (const [name, value] of Object.entries(values))
        if (isEmpty(current[name])) fill[name] = value;
    } else
      differences.push({
        field: "address",
        text: formatAddress(address),
        values,
      });
  }

  for (const [field, value] of [
    ["email", email],
    ["website", website],
  ] as const) {
    if (!value) continue;
    if (isEmpty(current[field])) fill[field] = value;
    else if (!isSameText(current[field], value))
      differences.push({ field, text: value, values: { [field]: value } });
  }
  return { fill, differences };
}
