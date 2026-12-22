import { Metadata } from "next";

// The events pages are only for coordinators and other insiders: keep them
// out of search engines and AI answers. next.config.mjs also sends an
// X-Robots-Tag header and app/robots.ts blocks AI crawlers.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  // Don't inherit the root layout's canonical and language alternates.
  alternates: null,
};

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
