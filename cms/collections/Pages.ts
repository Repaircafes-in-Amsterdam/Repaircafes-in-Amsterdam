import type { CollectionConfig } from "payload";
import {
  admin,
  editor,
  editorOrPublished,
  isOrganiser,
  manager,
} from "../access";
import { pageBlocks } from "../blocks";
import { localizedText } from "../fields/localizedText";
import { localizedTextarea } from "../fields/localizedTextarea";
import { keepSlugWhenRestoring, pageSlug } from "../fields/slug";
import { translations } from "../fields/translations";
import { draftsOnly } from "../hooks/draftsOnly";
import { explainTakenName } from "../hooks/explainTakenName";
import { revalidatePublishedHooks } from "../hooks/revalidate";
import { slugRedirectHooks } from "../hooks/slugRedirects";
import { validateDrafts } from "../hooks/validateDrafts";
import { previewIn } from "../preview";
import { revertEndpoint } from "../revertEndpoint";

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
    // It could put Dutch texts in the English version, and then nothing says a translation is missing
    disableCopyToLocale: true,
    // Goes back to the published version in both languages
    components: {
      edit: {
        Status: {
          path: "/cms/components/Status",
          serverProps: { collection: "pages" },
        },
      },
    },
    hidden: ({ user }) =>
      isOrganiser(user as Parameters<typeof isOrganiser>[0]),
    ...previewIn("pages"),
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "_status", "updatedAt"],
    pagination: { defaultLimit: 50 },
    description: {
      nl: "Een nieuwe pagina is te vinden via links en zoekmachines. Een beheerder kan die ook in het menu zetten.",
      en: "A new page can be found through links and search engines. An admin can also put it in the menu.",
    },
  },
  endpoints: [revertEndpoint("pages")],
  versions: { drafts: true, maxPerDoc: 50 },
  hooks: {
    beforeOperation: [draftsOnly],
    ...slugRedirectHooks,
    ...revalidate,
    beforeValidate: [keepSlugWhenRestoring, validateDrafts],
    afterError: [explainTakenName],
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
    translations("pages"),
    pageSlug,
  ],
};
