import type { CollectionAdminOptions, Field } from "payload";
import { managerOrOwnField } from "../access";
import type { CollectionWithPages } from "../pagePaths";

/** Without one there's nothing waiting for a community manager, like for a draft that isn't finished. */
export const approvalOptions = [
  {
    value: "submitted",
    label: { nl: "Wacht op goedkeuring", en: "Waiting for approval" },
  },
  {
    // With feedback
    value: "sent-back",
    label: { nl: "Aanpassingen nodig", en: "Needs changes" },
  },
] as const;

export type Approval = (typeof approvalOptions)[number]["value"];

/** What to do while saving a draft, as "approval" in the query of the request. */
export type ApprovalAction = "submit" | "send-back";

export const MAX_MESSAGE_LENGTH = 2000;

/**
 * Keeps track of what organisers submitted. Nobody can change these directly: saving a form that was
 * opened earlier would then undo what someone else did meanwhile. See cms/hooks/approval.ts.
 */
export const approvalFields = (collection: CollectionWithPages): Field[] => {
  const access = {
    create: () => false,
    read: managerOrOwnField(collection),
    update: () => false,
  };
  return [
    {
      name: "approval",
      type: "select",
      label: { nl: "Goedkeuring", en: "Approval" },
      options: [...approvalOptions],
      access,
      admin: {
        disableBulkEdit: true,
        // At the top of the form, what it means instead of a field to fill in
        components: { Field: "/cms/components/ApprovalNotice" },
      },
    },
    {
      name: "approvalMessage",
      type: "textarea",
      label: { nl: "Commentaar", en: "Feedback" },
      access,
      admin: {
        hidden: true,
        disableBulkEdit: true,
        disableListColumn: true,
        disableListFilter: true,
      },
    },
  ];
};

export const approvalComponents = (
  collection: CollectionWithPages,
): NonNullable<CollectionAdminOptions["components"]> => ({
  beforeListTable: ["/cms/components/WaitingForApproval"],
  edit: {
    // Organisers submit for approval instead of publishing
    PublishButton: "/cms/components/SubmitOrPublishButton",
    Status: { path: "/cms/components/Status", serverProps: { collection } },
  },
});
