import type { CollectionConfig } from "payload";
import { admin, editor, editorOrPublished, manager } from "../access";
import { pageBlocks } from "../blocks";
import { localizedText } from "../fields/localizedText";
import { localizedTextarea } from "../fields/localizedTextarea";
import { pageSlug } from "../fields/slug";
import { translations } from "../fields/translations";
import { draftsOnlyForAssistant } from "../hooks/draftsOnlyForAssistant";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { validateDrafts } from "../hooks/validateDrafts";

const revalidate = revalidatePublishedHooks("pages");

// Pages with only content, like /about. See app/[locale]/[slug]/page.tsx.
export const Pages: CollectionConfig = {
  slug: "pages",
  labels: {
    singular: { nl: "Pagina", en: "Page" },
    plural: { nl: "Pagina's", en: "Pages" },
  },
  access: {
    create: editor,
    read: editorOrPublished,
    readVersions: manager,
    update: editor,
    // The menu links to some of these
    delete: admin,
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "_status", "updatedAt"],
    pagination: { defaultLimit: 50 },
    description: {
      nl: "Een nieuwe pagina komt niet vanzelf in het menu, maar is wel te vinden via links en zoekmachines.",
      en: "A new page isn't added to the menu, but can be found through links and search engines.",
    },
  },
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
    beforeOperation: [draftsOnlyForAssistant],
    ...slugRedirectHooks,
    ...revalidate,
    beforeValidate: [validateDrafts],
    beforeChange: [
      ...slugRedirectHooks.beforeChange,
      ...revalidate.beforeChange,
    ],
    afterChange: [...slugRedirectHooks.afterChange, ...revalidate.afterChange],
  },
  fields: [
    localizedText({
      name: "title",
      label: { nl: "Titel", en: "Title" },
      required: true,
    }),
    localizedTextarea({
      name: "description",
      label: { nl: "Beschrijving", en: "Description" },
      required: true,
      admin: {
        description: {
          nl: "Voor zoekmachines, bijvoorbeeld: Over Repair Cafés in het algemeen en vaak voorkomende vragen",
          en: "For search engines, for example: About Repair Cafés in general and frequently asked questions",
        },
      },
    }),
    {
      // Both languages have the same blocks, only the texts within them are translated
      name: "content",
      type: "blocks",
      label: { nl: "Inhoud", en: "Content" },
      labels: {
        singular: { nl: "Blok", en: "Block" },
        plural: { nl: "Blokken", en: "Blocks" },
      },
      required: true,
      minRows: 1,
      blocks: pageBlocks,
    },
    translations,
    pageSlug,
  ],
};
