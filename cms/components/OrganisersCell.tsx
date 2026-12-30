"use client";

import { DefaultCell, useTranslation } from "@payloadcms/ui";
import type { DefaultCellComponentProps } from "payload";
import type { Cafe } from "../payload-types";

/** The names, with the same text as on the edit page when there are none, instead of Payload's "<No Organisers>". */
export default function OrganisersCell(props: DefaultCellComponentProps) {
  const { i18n } = useTranslation();
  const organisers: Cafe["organisers"] = props.cellData;
  if (organisers?.docs?.length) return <DefaultCell {...props} />;
  return i18n.language === "nl"
    ? "Nog geen organisatoren."
    : "No organisers yet.";
}
