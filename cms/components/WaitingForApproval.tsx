import type { BeforeListTableServerProps } from "payload";
import { isManager, isOrganiser } from "../access";
import type { OrganisedCollection } from "../pagePaths";

/** Above the tables of community managers: a link that filters on what's waiting for them. */
export default async function WaitingForApproval({
  collectionConfig,
  i18n,
  payload,
  user,
}: BeforeListTableServerProps) {
  // The theme adds a delete button to every row, also for who can't delete. See components.css.
  if (isOrganiser(user)) return <span className="without-delete" hidden />;
  if (!isManager(user)) return null;
  const collection = collectionConfig.slug as OrganisedCollection;
  const { totalDocs } = await payload.find({
    collection,
    depth: 0,
    draft: true,
    joins: false,
    limit: 1,
    overrideAccess: true,
    select: { name: true },
    where: { approval: { equals: "submitted" } },
  });
  if (!totalDocs) return null;

  // The way Payload's own filters write it, so it can be changed or removed there
  const query = new URLSearchParams({
    "where[or][0][and][0][approval][equals]": "submitted",
  });
  return (
    <p className="waiting-for-approval">
      <a
        href={`${payload.config.routes.admin}/collections/${collection}?${query}`}
      >
        {i18n.language === "nl"
          ? `Wacht op goedkeuring (${totalDocs})`
          : `Waiting for approval (${totalDocs})`}
      </a>
    </p>
  );
}
