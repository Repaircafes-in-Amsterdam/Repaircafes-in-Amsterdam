import DetailsSection from "./DetailsSection";
import { Link } from "@/i18n/navigation";
import ExternalLink from "@/app/icons/ExternalLink.svg?react";
import upperFirst from "@/app/utils/upperFirst";
import { useTranslations } from "next-intl";

export default function LinksSection({
  title,
  className,
  links,
  name,
}: {
  title: string;
  className?: string;
  /** The ones without a link are left out */
  links: Record<string, string | null | undefined>;
  name: string;
}) {
  const t = useTranslations();
  const filled = Object.entries(links).filter(([, href]) => href);
  if (!filled.length) return null;
  return (
    <DetailsSection title={title} className={className}>
      <ul className="flex flex-col gap-1">
        {filled.map(([type, href]) => (
          <li key={type}>
            <Link
              href={href as string}
              className="mt-1 flex items-center gap-1"
              rel="noreferrer"
              target="_blank"
              data-ph-capture-attribute-link-type={type}
            >
              <ExternalLink className="shrink-0" aria-hidden />
              <div>
                <strong className="font-medium">
                  {type === "orgPage" ? t("repaircafe-page") : upperFirst(type)}
                </strong>
                {` ${t("of")} ${name}`}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </DetailsSection>
  );
}
