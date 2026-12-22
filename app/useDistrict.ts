import { useTranslations } from "next-intl";
import getParamHook from "./getParamHook";
import { useMemo } from "react";

export const defaultValue = "any";

const values = [
  defaultValue,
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

export default getParamHook("district", defaultValue);

export function useDistrictOptions(value: string) {
  const t = useTranslations("districts");

  const options = useMemo(
    () =>
      values.map((value) => ({
        value,
        label: t(value),
      })),
    [t],
  );

  return { label: t(value), options };
}
