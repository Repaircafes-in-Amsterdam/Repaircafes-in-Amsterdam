import ChevronRight from "@/app/icons/ChevronRight.svg?react";
import LocaleToggleGroup from "./components/LocaleToggleGroup";
import type { MenuLink as MenuLinkData } from "./data/menu";
import MenuLink from "./MenuLink";
import classes from "./utils/classes";

export default function MobileMenu({
  links,
  isOpen,
  onOpenChange,
}: {
  links: MenuLinkData[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <nav
      className={classes(
        "border-blue absolute z-20 w-full border-b-2 bg-white",
        !isOpen && "hidden",
      )}
      onClick={() => onOpenChange(false)}
    >
      {links.map((link) => (
        <MenuLink
          key={link.id}
          link={link}
          className="focus-visible:bg-blue-250 [@media(hover:hover)]:hover:bg-blue-250 flex items-center justify-between gap-3 p-3 pr-2.5 font-medium focus-visible:text-blue-600 focus-visible:outline-hidden focus-visible:-outline-offset-2 [@media(hover:hover)]:hover:text-blue-600"
        >
          {link.text}
          <ChevronRight aria-hidden />
        </MenuLink>
      ))}
      <div className="flex justify-end p-3">
        <LocaleToggleGroup />
      </div>
    </nav>
  );
}
