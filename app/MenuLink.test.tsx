import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import MenuLink from "./MenuLink";

vi.mock("@/i18n/navigation", () => ({
  Link: (props: ComponentProps<"a">) => <a {...props} />,
  usePathname: () => "/map",
}));

const render = (href: string) =>
  renderToStaticMarkup(
    <MenuLink
      link={{ id: "1", text: "Map", href, isOwnPage: true, onPhones: true }}
    >
      {href}
    </MenuLink>,
  );

it("marks the current page, whatever comes after ? or #", () => {
  for (const href of ["/map", "/map?district=Noord", "/map#section"]) {
    expect(render(href), href).toContain('aria-current="page"');
    expect(render(href), href).toContain(`href="${href}"`);
  }
  for (const href of ["/", "/mapping", "/about?from=/map"])
    expect(render(href), href).not.toContain("aria-current");
});
