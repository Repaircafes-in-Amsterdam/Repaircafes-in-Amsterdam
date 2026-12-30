"use client";

import { SlugField } from "@payloadcms/ui";
import type { TextFieldClientProps } from "payload";

/** Payload's own field for a slug, without its buttons for who can't change it. */
export default function PageSlugInput({
  field,
  ...props
}: TextFieldClientProps) {
  return (
    <SlugField
      {...props}
      field={{ ...field, admin: { ...field.admin, readOnly: props.readOnly } }}
      useAsSlug="title"
    />
  );
}
