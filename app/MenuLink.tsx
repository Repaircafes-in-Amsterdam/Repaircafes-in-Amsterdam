import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { MenuLink as MenuLinkData } from "./data/menu";

/** A link of the menu, in the language of the visitor. Other websites open in a new tab. */
export default function MenuLink({
  link: { href, isOwnPage },
  className,
  children,
}: {
  link: MenuLinkData;
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  if (!isOwnPage) {
    const isWebsite = /^https?:/.test(href);
    return (
      <a
        href={href}
        className={className}
        {...(isWebsite && { target: "_blank", rel: "noopener" })}
      >
        {children}
      </a>
    );
  }
  // The link can have a part after ? or #, the pathname never has
  const isCurrent = pathname === href.split(/[?#]/)[0];
  return (
    <Link
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}
