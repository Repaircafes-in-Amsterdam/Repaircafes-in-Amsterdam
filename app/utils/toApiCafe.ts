import { ApiCafe, RC } from "@/app/types";
import getOpeningTimesText from "./getOpeningTimesText";

/** The public API has the opening times as complete texts, including the times. */
export default function toApiCafe(rc: RC): ApiCafe {
  return {
    ...rc,
    open: Object.fromEntries(
      Object.keys(rc.open).map((locale) => [
        locale,
        getOpeningTimesText(rc, locale),
      ]),
    ),
  };
}
