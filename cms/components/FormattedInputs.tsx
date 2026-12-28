"use client";

import { TextInput, type TextInputProps, useField } from "@payloadcms/ui";
import { mergeFieldStyles } from "@payloadcms/ui/shared";
import type { TextFieldClientProps } from "payload";
import { useState } from "react";
import { showTime } from "@/app/utils/getTimeRange";
import { formatPostcode, formatTime } from "../utils/formatInput";

/**
 * A text field that corrects what's typed when leaving it. The server does the same when saving, since
 * that's also possible without leaving the field.
 */
function createFormattedInput(
  format: (value: string) => string,
  show = (value: string) => value,
) {
  return function FormattedInput({
    field,
    path: pathFromProps,
    readOnly,
  }: TextFieldClientProps) {
    const { customComponents, disabled, path, setValue, showError, value } =
      useField<string>({ potentiallyStalePath: pathFromProps });
    // Only while typing, so the text doesn't change under the cursor
    const [typed, setTyped] = useState<string>();

    const onBlur = () => {
      if (typed === undefined) return;
      setTyped(undefined);
      const formatted = format(typed);
      if (formatted !== value) setValue(formatted);
    };

    return (
      <TextInput
        {...customComponents}
        className={field.admin?.className}
        description={field.admin?.description}
        // The input gets all of these, but the type only knows autoComplete
        htmlAttributes={
          { autoComplete: "off", onBlur } as TextInputProps["htmlAttributes"]
        }
        label={field.label || undefined}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          setTyped(event.target.value);
          setValue(event.target.value);
        }}
        path={path}
        placeholder={field.admin?.placeholder}
        readOnly={readOnly || disabled}
        required={field.required}
        showError={showError}
        style={mergeFieldStyles(field)}
        value={typed ?? show(value ?? "")}
      />
    );
  };
}

/** Stored as 09:30, but shown as 9:30 like on the website. */
export const TimeInput = createFormattedInput(formatTime, showTime);

export const PostcodeInput = createFormattedInput(formatPostcode);
