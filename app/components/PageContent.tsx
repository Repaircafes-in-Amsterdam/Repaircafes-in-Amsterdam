import { Fragment } from "react";
import Mail from "@/app/icons/Mail.svg?react";
import type { Page } from "@/cms/payload-types";
import { getYouTubeId } from "@/cms/utils/youtube";
import Details from "./Details";
import DetailsSection from "./DetailsSection";
import RichText from "./RichText";
import Summary from "./Summary";
import Video from "./Video";

type Block = Page["content"][number];

/** The blocks of a page, see cms/blocks. */
export default function PageContent({
  content,
  locale,
}: {
  content: Page["content"];
  locale: string;
}) {
  return groupBlocks(content).map((blocks, index) => {
    const [first] = blocks;
    if (first.blockType === "contact")
      return (
        <DetailsSection key={index} title={first.heading} className="px-3 pb-3">
          <a
            href={`mailto:${first.email}`}
            className="flex items-center gap-1 break-all"
          >
            <Mail aria-hidden className="shrink-0" />
            {first.email}
          </a>
        </DetailsSection>
      );
    return (
      <div key={index} className="prose px-3 pb-3">
        {blocks.map((block, index) => (
          <ProseBlock key={index} block={block} locale={locale} />
        ))}
      </div>
    );
  });
}

/** Everything with the layout of a text goes together, so the space in between is the same as within a text. */
function groupBlocks(blocks: Block[]): Block[][] {
  const groups: Block[][] = [];
  for (const block of blocks) {
    const previous = groups.at(-1);
    if (
      previous &&
      block.blockType !== "contact" &&
      previous[0].blockType !== "contact"
    )
      previous.push(block);
    else groups.push([block]);
  }
  return groups;
}

function ProseBlock({ block, locale }: { block: Block; locale: string }) {
  switch (block.blockType) {
    case "text":
      return <RichText data={block.text} locale={locale} />;
    case "video": {
      const id = getYouTubeId(block.link);
      return (
        id && (
          <Video
            // Doesn't leave cookies until the video is played
            src={`https://www.youtube-nocookie.com/embed/${id}`}
            title={block.title}
          />
        )
      );
    }
    case "faq":
      return (
        <Fragment>
          {block.items.map(({ id, question, answer }, index) => (
            <Details key={id ?? index}>
              <Summary>{question}</Summary>
              <RichText data={answer} locale={locale} />
            </Details>
          ))}
        </Fragment>
      );
  }
}
