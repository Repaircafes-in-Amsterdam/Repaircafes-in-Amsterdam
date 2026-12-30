import {
  type JSXConvertersFunction,
  RichText as PayloadRichText,
} from "@payloadcms/richtext-lexical/react";
import type { SerializedLinkNode } from "@payloadcms/richtext-lexical";
import type { ReactNode } from "react";
import { getCafes } from "@/app/data/cafes";
import { getFestivals } from "@/app/data/festivals";
import { getPages } from "@/app/data/pages";
import getOwnPath from "@/app/utils/getOwnPath";
import { type CollectionWithPages, getPagePath } from "@/cms/pagePaths";
import type { TextBlock } from "@/cms/payload-types";
import { Link } from "@/i18n/navigation";
import Header from "./Header";

/** A text of the CMS. Only for on the server, so the browser doesn't have to load anything for it. */
export default async function RichText({
  data,
  locale,
}: {
  data: TextBlock["text"];
  locale: string;
}) {
  const cafes = await getCafes(locale);
  const docs: Record<CollectionWithPages, { id: number; slug: string }[]> = {
    cafes,
    festivals: await getFestivals(locale),
    pages: await getPages(locale),
  };

  /** Where a link to something in the CMS goes. Undefined when it isn't on the website. */
  const getDocPath = ({ relationTo, value }: Doc): string | undefined => {
    const collection = relationTo as CollectionWithPages;
    const id = typeof value === "object" ? value.id : value;
    const doc = docs[collection]?.find((doc) => doc.id === id);
    return doc && getPagePath(collection, doc.slug);
  };

  const renderLink = (
    { doc, linkType, url }: Partial<SerializedLinkNode["fields"]>,
    children: ReactNode,
  ) => {
    const isInternal = linkType === "internal";
    const path = isInternal ? doc && getDocPath(doc) : getOwnPath(url ?? "");
    if (path) return <Link href={path}>{children}</Link>;
    if (isInternal || !url) return <>{children}</>;
    const isWebsite = /^https?:/.test(url);
    return (
      <a href={url} {...(isWebsite && { target: "_blank", rel: "noopener" })}>
        {children}
      </a>
    );
  };

  const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
    ...defaultConverters,
    link: ({ node, nodesToJSX }) =>
      renderLink(node.fields, nodesToJSX({ nodes: node.children })),
    // Payload makes these of addresses in a text
    autolink: ({ node, nodesToJSX }) =>
      renderLink(node.fields, nodesToJSX({ nodes: node.children })),
    heading: ({ node, nodesToJSX }) => (
      <Header>{nodesToJSX({ nodes: node.children })}</Header>
    ),
    inlineBlocks: { cafeCount: () => <>{cafes.length}</> },
  });

  return (
    <PayloadRichText data={data} converters={converters} disableContainer />
  );
}

type Doc = NonNullable<SerializedLinkNode["fields"]["doc"]>;
