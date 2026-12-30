import type { Endpoint, Where } from "payload";
import { isManager } from "./access";
import type { CollectionWithPages } from "./pagePaths";

/**
 * GET /api/cafes/1/changes opens Payload's page that compares two versions, with the latest draft and
 * what's on the website. An address of our own, since a page that's open doesn't know the newest versions.
 */
export const changesEndpoint = (collection: CollectionWithPages): Endpoint => ({
  path: "/:id/changes",
  method: "get",
  handler: async (req) => {
    const { payload, routeParams, t, user } = req;
    if (!isManager(user))
      return Response.json(
        { errors: [{ message: t("error:notAllowedToPerformAction") }] },
        { status: 403 },
      );

    const id = Number(routeParams?.id);
    const findVersion = async (where: Where) => {
      const { docs } = await payload.findVersions({
        collection,
        depth: 0,
        limit: 1,
        pagination: false,
        req,
        sort: "-updatedAt",
        where: { and: [{ parent: { equals: id } }, where] },
      });
      return docs[0]?.id;
    };
    const [latest, published] = Number.isSafeInteger(id)
      ? await Promise.all([
          findVersion({ latest: { equals: true } }),
          findVersion({ "version._status": { equals: "published" } }),
        ])
      : [];
    if (!latest || !published)
      return Response.json(
        { errors: [{ message: t("error:notFound") }] },
        { status: 404 },
      );

    const { admin } = payload.config.routes;
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${admin}/collections/${collection}/${id}/versions/${latest}?versionFrom=${published}`,
      },
    });
  },
});
