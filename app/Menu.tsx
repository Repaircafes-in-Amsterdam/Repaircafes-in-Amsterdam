import type { MenuLink as MenuLinkData } from "./data/menu";
import MenuLink from "./MenuLink";
import classes from "./utils/classes";

export default function Menu({ links }: { links: MenuLinkData[] }) {
  return (
    <div className="flex gap-3 font-medium text-white">
      {links.map((link) => (
        <MenuLink
          key={link.id}
          link={link}
          className={classes(
            "aria-[current=page]:text-orange-450 text-white",
            !link.onPhones && "hidden md:block",
          )}
        >
          {link.text}
        </MenuLink>
      ))}
    </div>
  );
}
