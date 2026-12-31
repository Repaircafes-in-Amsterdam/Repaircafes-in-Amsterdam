import { Gutter } from "@payloadcms/ui";
import type { AdminViewServerProps } from "payload";
import { isManager, isOrganiser } from "../access";
import { getToday } from "../utils/today";
import StartPageManager from "./StartPageManager";
import StartPageOrganiser from "./StartPageOrganiser";

/** Instead of the start page of the theme, which counts everything. This shows what needs doing. */
export default function StartPage({ initPageResult }: AdminViewServerProps) {
  const { i18n, payload, user } = initPageResult.req;
  if (!user) return null;
  const props = {
    adminRoute: payload.config.routes.admin,
    language: i18n.language === "nl" ? ("nl" as const) : ("en" as const),
    payload,
    today: getToday(),
    user,
  };
  return (
    <Gutter className="dashboard start-page">
      {isManager(user) && <StartPageManager {...props} />}
      {isOrganiser(user) && <StartPageOrganiser {...props} />}
    </Gutter>
  );
}

export type StartPageProps = {
  adminRoute: string;
  language: "nl" | "en";
  payload: AdminViewServerProps["initPageResult"]["req"]["payload"];
  today: Temporal.PlainDate;
  user: NonNullable<AdminViewServerProps["initPageResult"]["req"]["user"]>;
};
