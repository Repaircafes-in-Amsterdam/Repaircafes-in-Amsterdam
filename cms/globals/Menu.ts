import {
  type ArrayFieldValidation,
  type GlobalConfig,
  type TextFieldSingleValidation,
} from "payload";
import { array } from "payload/shared";
import { admin, isAdmin } from "../access";
import { localizedText } from "../fields/localizedText";
import { translations } from "../fields/translations";
import { menuLink } from "../fields/validators";
import { webLink } from "../fields/webLink";
import { keepPublishedHooks } from "../hooks/keepPublished";
import { revalidateMenuHooks } from "../hooks/revalidate";
import { validateGlobalDrafts } from "../hooks/validateDrafts";
import type { Menu as MenuData } from "../payload-types";
import { revertMenuEndpoint } from "../revertEndpoint";

type Link = MenuData["links"][number];

// What fits next to the logo, on a screen of 768 pixels wide and on a phone
export const MAX_LINKS = 5;
export const MAX_ON_PHONES = 3;

const validateLinks: ArrayFieldValidation = (value, options) => {
  const { data, req } = options;
  const isDutch = req.i18n.language === "nl";
  // While editing the value is only the number of links
  const links = (
    Array.isArray(value) ? value : (data as Partial<MenuData>)?.links
  ) as Partial<Link>[] | undefined;
  if (Array.isArray(links)) {
    if (links.length > MAX_LINKS)
      return isDutch
        ? `Er passen maximaal ${MAX_LINKS} links in het menu`
        : `At most ${MAX_LINKS} links fit in the menu`;
    if (links.filter((link) => link?.onPhones).length > MAX_ON_PHONES)
      return isDutch
        ? `Er passen maximaal ${MAX_ON_PHONES} links in de bovenste balk op telefoons`
        : `At most ${MAX_ON_PHONES} links fit in the top bar on phones`;
  }
  return array(value, options);
};

const isPage = (link: Partial<Link> | undefined) => link?.type !== "url";

const validateUrl: TextFieldSingleValidation = (value, options) =>
  // Can still be there after choosing a page instead
  isPage(options.siblingData as Partial<Link>) || menuLink(value, options);

// The links at the top of the website, see app/data/menu.ts
export const Menu: GlobalConfig = {
  slug: "menu",
  label: { nl: "Menu", en: "Menu" },
  // Not public, since it can have links to pages that aren't on the website. The website leaves those out.
  access: { read: admin, readVersions: admin, update: admin },
  admin: {
    components: {
      elements: {
        // Goes back to the published version in both languages
        Status: "/cms/components/StatusLine",
      },
    },
    description: {
      nl: `De links bovenaan de website, in deze volgorde. Er passen er maximaal ${MAX_LINKS}, met korte teksten.`,
      en: `The links at the top of the website, in this order. At most ${MAX_LINKS} fit, with short texts.`,
    },
    hidden: ({ user }) => !isAdmin(user as Parameters<typeof isAdmin>[0]),
  },
  endpoints: [revertMenuEndpoint],
  versions: { drafts: true, max: 50 },
  hooks: {
    beforeOperation: keepPublishedHooks.beforeOperation,
    beforeValidate: [validateGlobalDrafts],
    beforeChange: revalidateMenuHooks.beforeChange,
    afterChange: [
      ...keepPublishedHooks.afterChange,
      ...revalidateMenuHooks.afterChange,
    ],
  },
  fields: [
    {
      // Both languages have the same links, only the texts are translated
      name: "links",
      type: "array",
      label: { nl: "Links", en: "Links" },
      labels: {
        singular: { nl: "Link", en: "Link" },
        plural: { nl: "Links", en: "Links" },
      },
      required: true,
      minRows: 1,
      maxRows: MAX_LINKS,
      validate: validateLinks,
      admin: {
        initCollapsed: true,
        components: {
          RowLabel: "/cms/components/RowLabels#MenuLinkLabel",
          beforeInput: ["/cms/components/KeepRowsOpen"],
        },
      },
      fields: [
        localizedText({
          name: "text",
          label: { nl: "Tekst", en: "Text" },
          required: true,
        }),
        {
          name: "type",
          type: "radio",
          label: { nl: "Verwijst naar", en: "Links to" },
          required: true,
          defaultValue: "page",
          options: [
            { value: "page", label: { nl: "Pagina", en: "Page" } },
            { value: "url", label: { nl: "URL", en: "URL" } },
          ],
        },
        {
          name: "page",
          type: "relationship",
          label: { nl: "Pagina", en: "Page" },
          relationTo: "pages",
          required: true,
          admin: {
            condition: (_, link) => isPage(link),
            description: {
              nl: "De link staat alleen op de website als de pagina gepubliceerd is.",
              en: "The link is only on the website while the page is published.",
            },
          },
        },
        webLink({
          name: "url",
          label: { nl: "URL", en: "URL" },
          required: true,
          validate: validateUrl,
          placeholder: "/map",
          admin: {
            condition: (_, link) => !isPage(link),
            description: {
              nl: "Een andere website, of een vast onderdeel van onze eigen website zoals / (agenda) of /map (kaart). Zonder taal, dus niet /en/map.",
              en: "Another website, or a fixed part of our own like / (agenda) or /map. Without a language, so not /en/map.",
            },
          },
        }),
        {
          name: "onPhones",
          type: "checkbox",
          label: {
            nl: "Toon in de bovenste balk op telefoons",
            en: "Show in the top bar on phones",
          },
          defaultValue: false,
          admin: {
            description: {
              nl: `Maximaal ${MAX_ON_PHONES}. Het menu achter de knop heeft altijd alle links.`,
              en: `At most ${MAX_ON_PHONES}. The menu behind the button always has all links.`,
            },
          },
        },
      ],
    },
    translations("menu"),
  ],
};
