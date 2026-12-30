import type { TextField, TextFieldSingleValidation } from "payload";
import { formatLink } from "../utils/formatInput";

type Options = Pick<TextField, "name" | "label"> & {
  validate: TextFieldSingleValidation;
  placeholder: string;
};

/** A link to a website, which gets https:// when that's missing. */
export const webLink = ({ placeholder, ...field }: Options): TextField =>
  ({
    ...field,
    type: "text",
    hooks: { beforeChange: [({ value }) => formatLink(value)] },
    admin: {
      placeholder,
      components: { Field: "/cms/components/FormattedInputs#LinkInput" },
    },
  }) as TextField;
