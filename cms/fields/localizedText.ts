import type { TextField } from "payload";
import { translationComponents } from "./localizedTextarea";

/** Like localizedTextarea, for a text of one line. */
export const localizedText = (field: Omit<TextField, "type">) =>
  ({
    ...field,
    type: "text",
    localized: true,
    admin: { ...field.admin, components: translationComponents },
  }) as TextField;
