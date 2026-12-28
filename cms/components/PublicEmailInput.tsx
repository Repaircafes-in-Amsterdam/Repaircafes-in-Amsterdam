"use client";

import { TextInput, type TextInputProps, useField } from "@payloadcms/ui";
import { mergeFieldStyles } from "@payloadcms/ui/shared";
import type { EmailFieldClientProps } from "payload";

/**
 * An email address that isn't the one of the person who's editing, so password managers shouldn't
 * offer to fill it in. They ignore autocomplete="off", and each has its own attribute instead.
 */
export default function PublicEmailInput({
  field,
  path: pathFromProps,
  readOnly,
}: EmailFieldClientProps) {
  const { customComponents, disabled, path, setValue, showError, value } =
    useField<string>({ potentiallyStalePath: pathFromProps });

  return (
    <TextInput
      {...customComponents}
      className={["email", field.admin?.className].filter(Boolean).join(" ")}
      description={field.admin?.description}
      // The input gets all of these, but the type only knows autoComplete
      htmlAttributes={
        {
          autoComplete: "off",
          type: "email",
          // Bitwarden only follows its attribute for who turned that on, but always skips search
          // fields, which it recognizes by their name. Payload doesn't use the name.
          name: `${path}-search`,
          "data-bwignore": "true",
          "data-1p-ignore": "true", // 1Password
          "data-form-type": "other", // Dashlane
          "data-lpignore": "true", // LastPass
          "data-protonpass-ignore": "true", // Proton Pass
        } as TextInputProps["htmlAttributes"]
      }
      label={field.label}
      onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
        setValue(event.target.value)
      }
      path={path}
      placeholder={field.admin?.placeholder}
      readOnly={readOnly || disabled}
      required={field.required}
      showError={showError}
      style={mergeFieldStyles(field)}
      value={value ?? ""}
    />
  );
}
