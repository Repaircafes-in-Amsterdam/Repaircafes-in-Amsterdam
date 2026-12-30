import type { ServerProps } from "payload";
import { isOrganiser } from "../access";
import type { CollectionWithPages } from "../pagePaths";
import StatusLine from "./StatusLine";

/**
 * Instead of Payload's own status. For organisers that says "Draft" about something with a published
 * version, since they can't read the versions.
 */
export default async function Status({
  collection,
  id,
  payload,
  user,
}: ServerProps & { collection: CollectionWithPages; id?: number | string }) {
  if (!isOrganiser(user)) return <StatusLine />;
  const { totalDocs } = await payload.count({
    collection,
    overrideAccess: true,
    where: { id: { equals: id }, _status: { equals: "published" } },
  });
  return <StatusLine isPublished={totalDocs > 0} isReadOnly />;
}
