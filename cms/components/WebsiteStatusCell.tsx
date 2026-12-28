"use client";

import type { DefaultCellComponentProps } from "payload";
import { BoolCell } from "payload-theme/client";
import { splitWebsiteStatus } from "../utils/splitWebsiteStatus";

/** A check mark or cross, like the theme shows for checkboxes, with a note when there's more to tell. */
export default function WebsiteStatusCell({
  cellData,
}: DefaultCellComponentProps) {
  if (typeof cellData !== "string" || !cellData) return null;
  const { isOnWebsite, note } = splitWebsiteStatus(cellData);
  return (
    <span className="website-status-cell" title={cellData}>
      <BoolCell cellData={isOnWebsite} />
      {note && <span>{note}</span>}
    </span>
  );
}
