"use client";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import useOutsideOfficeHours from "../useOutsideOfficeHours";
import Checkbox, { type CheckboxProps } from "./Checkbox";

// The fallback is part of the static shell, which doesn't know the search params.
export default function OfficeHoursCheckbox() {
  return (
    <Suspense fallback={<Field checked={false} />}>
      <FieldWithParams />
    </Suspense>
  );
}

function FieldWithParams() {
  const { value, setValue } = useOutsideOfficeHours();
  return (
    <Field
      checked={value === "true"}
      onCheckedChange={(value) => setValue(String(value))}
    />
  );
}

function Field(props: Pick<CheckboxProps, "checked" | "onCheckedChange">) {
  const t = useTranslations();
  return (
    <Checkbox
      id="office-hours"
      label={t("outside-office-hours-only")}
      {...props}
    />
  );
}
