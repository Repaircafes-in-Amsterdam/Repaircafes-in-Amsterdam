import type { Field, RowField, TextField } from "payload";
import { formatTime } from "../utils/formatInput";
import { endTime, time, withSibling } from "./validators";

type Options = { required?: boolean; width?: string };

/** A start and end time, for next to each other in a row. When optional: both or neither. */
export function timeFields({ required, width }: Options): RowField["fields"] {
  const shared = {
    type: "text",
    required,
    hooks: { beforeChange: [({ value }) => formatTime(value)] },
  } satisfies Partial<TextField>;
  const getAdmin = (placeholder: string): TextField["admin"] => ({
    width,
    placeholder: required ? placeholder : undefined,
    components: { Field: "/cms/components/FormattedInputs#TimeInput" },
  });

  const fields: Field[] = [
    {
      ...shared,
      name: "startTime",
      label: { nl: "Begintijd", en: "Start time" },
      validate: required ? time : withSibling("endTime", time),
      admin: getAdmin("10:00"),
    },
    {
      ...shared,
      name: "endTime",
      label: { nl: "Eindtijd", en: "End time" },
      validate: required ? endTime : withSibling("startTime", endTime),
      admin: getAdmin("16:00"),
    },
  ];
  return fields;
}
