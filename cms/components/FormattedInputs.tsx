"use client";

import { TextInput, type TextInputProps, useField } from "@payloadcms/ui";
import { mergeFieldStyles } from "@payloadcms/ui/shared";
import type { TextFieldClientProps } from "payload";
import { type InputHTMLAttributes, useState } from "react";
import { showTime } from "@/app/utils/getTimeRange";
import { formatLink, formatPostcode, formatTime } from "../utils/formatInput";

/**
 * A text field that corrects what's typed when leaving it. The server does the same when saving, since
 * that's also possible without leaving the field.
 */
function createFormattedInput(
  format: (value: string) => string,
  show = (value: string) => value,
  attributes: InputHTMLAttributes<HTMLInputElement> = {},
) {
  return function FormattedInput({
    field,
    path: pathFromProps,
    readOnly,
  }: TextFieldClientProps) {
    const { customComponents, disabled, path, setValue, showError, value } =
      useField<string>({ potentiallyStalePath: pathFromProps });
    // Shows the text as it is while typing, so it doesn't change under the cursor
    const [isTyping, setIsTyping] = useState(false);

    const onBlur = () => {
      if (!isTyping) return;
      setIsTyping(false);
      const formatted = format(value ?? "");
      if (formatted !== value) setValue(formatted);
    };

    return (
      <TextInput
        {...customComponents}
        className={field.admin?.className}
        description={field.admin?.description}
        // The input gets all of these, but the type only knows autoComplete
        htmlAttributes={
          {
            autoComplete: "off",
            ...attributes,
            onBlur,
          } as TextInputProps["htmlAttributes"]
        }
        label={field.label || undefined}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          setIsTyping(true);
          setValue(event.target.value);
        }}
        path={path}
        placeholder={field.admin?.placeholder}
        readOnly={readOnly || disabled}
        required={field.required}
        showError={showError}
        style={mergeFieldStyles(field)}
        value={isTyping ? value : show(value ?? "")}
      />
    );
  };
}

/** Stored as 09:30, but shown as 9:30 like on the website. */
export const TimeInput = createFormattedInput(formatTime, showTime);

export const PostcodeInput = createFormattedInput(formatPostcode);

export const LinkInput = createFormattedInput(formatLink, undefined, {
  autoCapitalize: "none",
  inputMode: "url",
});
