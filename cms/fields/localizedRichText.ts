import {
  BlocksFeature,
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
} from "@payloadcms/richtext-lexical";
import type {
  Block,
  RichTextField,
  RichTextFieldValidation,
  TextField,
} from "payload";
import { richText } from "payload/shared";
import { collectionsWithPages } from "../pagePaths";
import { isFilledIn } from "../utils/localizedFields";
import { translationComponents } from "./localizedTextarea";
import { textLink } from "./validators";

/** The number of Repair Cafés, in the middle of a sentence. The website fills it in. */
const cafeCount: Block = {
  slug: "cafeCount",
  interfaceName: "CafeCountBlock",
  labels: {
    singular: { nl: "Aantal Repair Cafés", en: "Number of Repair Cafés" },
    plural: { nl: "Aantal Repair Cafés", en: "Number of Repair Cafés" },
  },
  admin: { disableBlockName: true },
  fields: [],
};

const link = LinkFeature({
  // Things on our own website are chosen from a list, so the link follows the language and the slug
  enabledCollections: collectionsWithPages,
  // The website only needs to know which one it is
  maxDepth: 0,
  fields: ({ defaultFields }) =>
    defaultFields
      // The website decides this: other websites do, our own pages don't
      .filter(({ name }) => name !== "newTab")
      .map((field) =>
        field.name === "url"
          ? ({ ...field, validate: textLink } as TextField)
          : field,
      ),
});

/** Payload also accepts a required text with only spaces. */
const validate: RichTextFieldValidation = async (value, options) => {
  const result = await richText(value, options);
  if (result !== true || !options.required || isFilledIn(value)) return result;
  return options.req.t("validation:required");
};

/** A text with formatting, per language. */
export const localizedRichText = ({
  headings = false,
  ...field
}: Omit<RichTextField, "type" | "editor" | "localized"> & {
  headings?: boolean;
}): RichTextField => ({
  ...field,
  type: "richText",
  localized: true,
  validate,
  admin: { ...field.admin, components: translationComponents },
  editor: lexicalEditor({
    admin: { hideGutter: true },
    features: [
      FixedToolbarFeature(),
      ParagraphFeature(),
      // The title of the page is the h1, and the website's headings are an h3
      ...(headings ? [HeadingFeature({ enabledHeadingSizes: ["h3"] })] : []),
      BoldFeature(),
      ItalicFeature(),
      UnorderedListFeature(),
      OrderedListFeature(),
      link,
      BlocksFeature({ inlineBlocks: [cafeCount] }),
    ],
  }),
});
