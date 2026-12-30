import type { Endpoint, PayloadRequest } from "payload";
import { isEditorOrOrganiser } from "../access";
import { findAddress } from "./address";
import { findOnRepairCafeOrg, getOrgSlug } from "./repairCafeOrg";

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Only for people who can edit cafés or festivals, otherwise anyone could use our server for this.
 * Responds with 400 when something is missing, 404 when nothing is found and 502 when the other
 * service doesn't work.
 */
const lookup =
  (find: (params: URLSearchParams) => Promise<unknown> | undefined) =>
  async (req: PayloadRequest) => {
    if (!isEditorOrOrganiser(req.user))
      return json({ error: "Forbidden" }, 403);
    try {
      const search = find(req.searchParams);
      if (!search) return json({ error: "Incomplete" }, 400);
      const found = await search;
      return found ? json(found) : json({ error: "Not found" }, 404);
    } catch (error) {
      req.payload.logger.error({ err: error, msg: "Lookup failed" });
      return json({ error: "Lookup failed" }, 502);
    }
  };

export const lookupEndpoints: Endpoint[] = [
  {
    path: "/lookup-address",
    method: "get",
    handler: lookup((params) => {
      const address = params.get("address")?.trim();
      const city = params.get("city")?.trim() || "Amsterdam";
      if (!address) return;
      return findAddress(address, city, params.get("postcode") ?? undefined);
    }),
  },
  {
    path: "/lookup-org-page",
    method: "get",
    handler: lookup((params) => {
      const slug = getOrgSlug(params.get("link") ?? "");
      return slug ? findOnRepairCafeOrg(slug) : undefined;
    }),
  },
];
