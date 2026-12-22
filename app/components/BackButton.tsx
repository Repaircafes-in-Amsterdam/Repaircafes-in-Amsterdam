"use client";
import { ReactNode } from "react";
import useLinkPostfix from "@/app/utils/useLinkPostfix";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import ClientOnly from "./ClientOnly";

type Props = {
  className?: string;
  children: ReactNode;
  backHome?: boolean;
};

export default function BackButton(props: Props) {
  return (
    <ClientOnly fallback={<BackLink {...props} />}>
      <BackLinkWithParams {...props} />
    </ClientOnly>
  );
}

// Keeps the chosen filters, which are in the search params.
function BackLinkWithParams(props: Props) {
  const linkPostfix = useLinkPostfix();
  return <BackLink {...props} linkPostfix={linkPostfix} />;
}

function BackLink({
  className,
  children,
  backHome = false,
  linkPostfix = "",
}: Props & { linkPostfix?: string }) {
  const router = useRouter();
  const t = useTranslations();
  return (
    <Link
      href={`/${linkPostfix}`}
      className={className}
      aria-label={t("go-back")}
      title={t("go-back")}
      {...(!backHome ? { onClick: () => router.back() } : {})}
    >
      {children}
    </Link>
  );
}
