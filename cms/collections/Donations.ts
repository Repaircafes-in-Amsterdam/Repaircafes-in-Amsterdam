import type { Access, CollectionConfig } from "payload";
import {
  getOwnIds,
  isManager,
  isOrganiser,
  manager,
  managerField,
} from "../access";
import { paymentLink } from "../fields/validators";
import { webLink } from "../fields/webLink";
import { approveOnlyLinks, emailAboutDonations } from "../hooks/donations";
import { revalidateHooks } from "../hooks/revalidate";

/** Managers, and organisers for their own Repair Cafés. */
const own: Access = ({ req: { user } }) =>
  isManager(user) ||
  (isOrganiser(user) && { cafe: { in: getOwnIds(user, "cafes") } });

const createOwn: Access = ({ data, req: { user } }) =>
  isManager(user) ||
  (isOrganiser(user) && getOwnIds(user, "cafes").includes(Number(data?.cafe)));

const revalidate = revalidateHooks("donations");

/**
 * Where the donation URL of a Repair Café goes. Not on the Repair Café itself: changes to that wait for
 * approval, and payment links can expire every month. Here only the first one does.
 */
export const Donations: CollectionConfig = {
  slug: "donations",
  labels: {
    singular: { nl: "Betaallink", en: "Payment link" },
    plural: { nl: "Donaties", en: "Donations" },
  },
  // Not for visitors, they'd also see the ones that aren't approved
  access: { create: createOwn, read: own, update: own, delete: manager },
  admin: {
    useAsTitle: "link",
    defaultColumns: ["cafe", "link", "approved", "updatedAt"],
    description: {
      nl: "Waar de vaste donatielinks van de Repair Cafés naar verwijzen.",
      en: "Where the permanent donation links of the Repair Cafés go.",
    },
    // Organisers use the tab of their Repair Café, see cms/components/DonationLink.tsx
    hidden: ({ user }) => !isManager(user as Parameters<typeof isManager>[0]),
  },
  hooks: {
    beforeChange: [approveOnlyLinks],
    afterChange: [...revalidate.afterChange, emailAboutDonations],
    afterDelete: revalidate.afterDelete,
  },
  fields: [
    {
      name: "cafe",
      type: "relationship",
      relationTo: "cafes",
      label: "Repair Café",
      required: true,
      unique: true,
      // Otherwise the approval would move along
      access: { update: () => false },
      admin: { allowCreate: false },
    },
    webLink({
      name: "link",
      label: { nl: "Betaallink", en: "Payment link" },
      validate: paymentLink,
      placeholder: "https://tikkie.me/pay/voorbeeld",
    }),
    {
      name: "approved",
      type: "checkbox",
      label: { nl: "Goedgekeurd", en: "Approved" },
      defaultValue: false,
      access: { create: managerField, update: managerField },
      admin: {
        description: {
          nl: "Zonder vinkje werkt de donatielink niet. Met vinkje werken latere wijzigingen van de organisatoren meteen.",
          en: "When unchecked, the donation link doesn't work. When checked, later changes of the organisers work immediately.",
        },
      },
    },
  ],
};
