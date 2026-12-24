import { useTranslations } from "next-intl";
import getParamHook from "./getParamHook";
import { useMemo } from "react";
import { DISTRICTS } from "./constants";

export const defaultValue = "any";

const useHook = getParamHook("district", defaultValue);

export default function useDistrict() {
  const { value, setValue } = useHook();

  const t = useTranslations("district");

  const options = useMemo(
    () => [
      { value: defaultValue, label: t("any") },
      ...DISTRICTS.map((district) => ({ value: district, label: district })),
    ],
    [t],
  );

  return {
    value,
    label: value === defaultValue ? t("any") : value,
    options,
    setValue,
  };
}
