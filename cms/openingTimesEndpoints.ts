import type { Endpoint, PayloadRequest } from "payload";
import { isEditorOrOrganiser } from "./access";
import { describeRRuleProblem } from "./fields/rrule";
import { previewOpenings } from "./utils/previewOpenings";
import { getToday } from "./utils/today";

const forEditors =
  (respond: (req: PayloadRequest) => unknown) =>
  async (req: PayloadRequest) => {
    if (!isEditorOrOrganiser(req.user))
      return Response.json({ error: "Forbidden" }, { status: 403 });
    try {
      return Response.json(await respond(req));
    } catch {
      // Like a date that isn't one
      return Response.json({ error: "Invalid" }, { status: 400 });
    }
  };

/**
 * For what's in the form of the admin, so it doesn't have to be saved first. On the server, since the
 * library for the rules is large and needs Temporal.
 */
export const openingTimesEndpoints: Endpoint[] = [
  {
    path: "/preview-openings",
    method: "post",
    handler: forEditors(async (req) =>
      previewOpenings(await req.json?.(), req.i18n.language, getToday()),
    ),
  },
  {
    path: "/check-rrule",
    method: "get",
    handler: forEditors((req) => ({
      problem: describeRRuleProblem(
        req.searchParams.get("rrule") ?? "",
        req.i18n.language,
      ),
    })),
  },
];
