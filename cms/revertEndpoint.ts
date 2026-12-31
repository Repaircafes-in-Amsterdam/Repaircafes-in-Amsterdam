import { type Endpoint, type PayloadRequest, saveVersion } from "payload";
import { isAdmin, isManager } from "./access";
import type { CollectionWithPages } from "./pagePaths";

type Published = { _status?: string } & Record<string, unknown>;

const refuse = (message: string, status: number) =>
  Response.json({ errors: [{ message }] }, { status });

/**
 * Rejects all changes since the published version. It adds that version again as the latest one, so nothing
 * on the website changes. Payload's own way publishes the published version in just one language, together
 * with the changes in the other one.
 */
async function revert(
  req: PayloadRequest,
  // What's not in the versions is what's on the website
  published: Published | null,
  entity: Pick<
    Parameters<typeof saveVersion>[0],
    "collection" | "global" | "id"
  >,
): Promise<Response> {
  const { payload, t } = req;
  if (published?._status !== "published")
    return refuse(t("error:notFound"), 404);

  await saveVersion({
    ...entity,
    // Otherwise Payload thinks the rejected changes are newer
    docWithLocales: { ...published, updatedAt: new Date().toISOString() },
    operation: "update",
    payload,
    req,
    returning: false,
  });
  return Response.json({ message: t("general:updatedSuccessfully") });
}

/** POST /api/cafes/1/revert-to-published */
export const revertEndpoint = (collection: CollectionWithPages): Endpoint => ({
  path: "/:id/revert-to-published",
  method: "post",
  handler: async (req) => {
    const { payload, routeParams, t, user } = req;
    if (!isManager(user))
      return refuse(t("error:notAllowedToPerformAction"), 403);

    const id = Number(routeParams?.id);
    const published = Number.isSafeInteger(id)
      ? await payload.db.findOne<Published & { id: number }>({
          collection,
          locale: "all",
          req,
          where: { id: { equals: id } },
        })
      : null;
    return revert(req, published, {
      id,
      collection: payload.collections[collection].config,
    });
  },
});

/** POST /api/globals/menu/revert-to-published */
export const revertMenuEndpoint: Endpoint = {
  path: "/revert-to-published",
  method: "post",
  handler: async (req) => {
    const { payload, t, user } = req;
    if (!isAdmin(user))
      return refuse(t("error:notAllowedToPerformAction"), 403);

    const global = payload.globals.config.find(({ slug }) => slug === "menu")!;
    const published = await payload.db.findGlobal<Published>({
      slug: global.slug,
      locale: "all",
      req,
    });
    const response = await revert(req, published, { global });
    // Payload opens any draft that's newer than this, also when there's a later published version
    if (response.ok)
      await payload.db.updateGlobal({
        slug: global.slug,
        data: { ...published, updatedAt: new Date().toISOString() },
        req,
      });
    return response;
  },
};
