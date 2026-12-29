"use client";
import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { STOP_PREVIEW_PATH } from "@/cms/preview";

const ID = "preview-bar";
const subscribe = () => () => {};
// The live preview in the admin has its own controls
const isInFrame = () => window.self !== window.top;

/** Shown at the top of every page while previewing drafts, and keeps the page up to date. */
export default function PreviewBar({
  path,
  name,
}: {
  /** The page this was made for */
  path: string;
  /** What's previewed on this page, if anything */
  name?: string;
}) {
  const t = useTranslations("preview");
  const router = useRouter();
  const pathname = usePathname();
  const isHidden = useSyncExternalStore(subscribe, isInFrame, () => true);

  // Layouts stay the same when going to another page, but the agenda, the map and this bar depend on
  // which one is open
  useEffect(() => {
    if (pathname !== path) router.refresh();
  }, [pathname, path, router]);

  return (
    <aside
      id={ID}
      hidden={isHidden}
      className="bg-orange flex flex-wrap items-center justify-between gap-x-6 gap-y-2 p-3 text-blue-600"
    >
      <p>{name ? t("draft", { name }) : t("other")}</p>
      {/* Not a link, since those are opened in advance */}
      <form action={STOP_PREVIEW_PATH} method="post">
        <input type="hidden" name="path" value={pathname} />
        <button className="bg-blue cursor-pointer px-3 py-1.5 font-medium text-white">
          {t("stop")}
        </button>
      </form>
      <RefreshRouteOnSave
        refresh={router.refresh}
        serverURL={typeof window === "undefined" ? "" : window.location.origin}
      />
    </aside>
  );
}

/**
 * For pages with a draft. When the website was already open before the preview started, the bar is still
 * missing, which would make a draft look like it's published.
 */
export function EnsurePreviewBar() {
  const router = useRouter();
  useEffect(() => {
    if (!document.getElementById(ID)) router.refresh();
  }, [router]);
  return null;
}
