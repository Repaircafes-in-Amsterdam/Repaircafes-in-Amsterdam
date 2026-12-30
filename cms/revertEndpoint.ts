import { type Endpoint, saveVersion } from "payload";
import { isManager } from "./access";
import type { CollectionWithPages } from "./pagePaths";

/**
 * POST /api/cafes/1/revert-to-published rejects all changes since the published version. It adds that
 * version again as the latest one, so nothing on the website changes. Payload's own way publishes the
 * published version in just one language, together with the changes in the other one.
 */
export const revertEndpoint = (collection: CollectionWithPages): Endpoint => ({
  path: "/:id/revert-to-published",
  method: "post",
  handler: async (req) => {
    const { payload, routeParams, t, user } = req;
    const refuse = (message: string, status: number) =>
      Response.json({ errors: [{ message }] }, { status });
    if (!isManager(user))
      return refuse(t("error:notAllowedToPerformAction"), 403);

    const id = Number(routeParams?.id);
    // What's not in the versions is what's on the website
    const published =
      Number.isSafeInteger(id) &&
      (await payload.db.findOne<{ id: number; _status?: string }>({
        collection,
        locale: "all",
        req,
        where: { id: { equals: id } },
      }));
    if (!published || published._status !== "published")
      return refuse(t("error:notFound"), 404);

    await saveVersion({
      id,
      collection: payload.collections[collection].config,
      // Otherwise Payload thinks the rejected changes are newer
      docWithLocales: { ...published, updatedAt: new Date().toISOString() },
      operation: "update",
      payload,
      req,
      returning: false,
    });
    return Response.json({ message: t("general:updatedSuccessfully") });
  },
});
