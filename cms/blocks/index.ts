import type { Block } from "payload";
import { localizedRichText } from "../fields/localizedRichText";
import { localizedText } from "../fields/localizedText";
import { youTubeLink } from "../fields/validators";

// The parts a page is made of, in the order of the list to choose from. What they look like on the website
// is in app/components/PageContent.tsx, and their icons are in cms/theme.ts.

const admin: Block["admin"] = {
  // An extra name only for in the admin. The header already shows what's in the block.
  disableBlockName: true,
  components: { Label: "/cms/components/RowLabels#BlockLabel" },
};

const text: Block = {
  slug: "text",
  interfaceName: "TextBlock",
  labels: {
    singular: { nl: "Tekst", en: "Text" },
    plural: { nl: "Teksten", en: "Texts" },
  },
  admin,
  fields: [
    localizedRichText({
      name: "text",
      label: { nl: "Tekst", en: "Text" },
      required: true,
      headings: true,
    }),
  ],
};

const video: Block = {
  slug: "video",
  interfaceName: "VideoBlock",
  labels: {
    singular: { nl: "Video", en: "Video" },
    plural: { nl: "Video's", en: "Videos" },
  },
  admin,
  fields: [
    localizedText({
      name: "link",
      label: { nl: "Link naar YouTube", en: "YouTube link" },
      required: true,
      validate: youTubeLink,
      admin: { placeholder: "https://www.youtube.com/watch?v=xPXX7aFAVdY" },
    }),
    localizedText({
      name: "title",
      label: { nl: "Titel", en: "Title" },
      required: true,
      admin: {
        description: {
          nl: "Voor mensen die de website laten voorlezen, bijvoorbeeld: Video over een Repair Café in de praktijk",
          en: "For people who use a screen reader, for example: Video about a Repair Café in practice",
        },
      },
    }),
  ],
};

const faq: Block = {
  slug: "faq",
  interfaceName: "FaqBlock",
  labels: {
    singular: { nl: "Veelgestelde vragen", en: "FAQ" },
    plural: { nl: "Veelgestelde vragen", en: "FAQs" },
  },
  admin,
  fields: [
    {
      name: "items",
      type: "array",
      label: { nl: "Vragen", en: "Questions" },
      labels: {
        singular: { nl: "Vraag", en: "Question" },
        plural: { nl: "Vragen", en: "Questions" },
      },
      required: true,
      minRows: 1,
      admin: {
        initCollapsed: true,
        components: {
          RowLabel: "/cms/components/RowLabels#FaqItemLabel",
          beforeInput: ["/cms/components/KeepRowsOpen"],
        },
      },
      fields: [
        localizedText({
          name: "question",
          label: { nl: "Vraag", en: "Question" },
          required: true,
        }),
        localizedRichText({
          name: "answer",
          label: { nl: "Antwoord", en: "Answer" },
          required: true,
        }),
      ],
    },
  ],
};

const contact: Block = {
  slug: "contact",
  interfaceName: "ContactBlock",
  labels: {
    singular: { nl: "Contact", en: "Contact" },
    plural: { nl: "Contact", en: "Contact" },
  },
  admin,
  fields: [
    localizedText({
      name: "heading",
      label: { nl: "Kopje", en: "Heading" },
      required: true,
    }),
    {
      name: "email",
      type: "email",
      label: { nl: "E-mailadres", en: "Email address" },
      required: true,
    },
  ],
};

export const pageBlocks: Block[] = [text, video, faq, contact];
