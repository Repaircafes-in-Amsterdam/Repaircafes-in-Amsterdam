"use client";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import { useEffect } from "react";

export default function CSPostHogProvider({ children, isPreview }) {
  useEffect(() => {
    // Previews of drafts don't count as visits. When it was already started before the preview, this
    // drops everything from now on.
    if (isPreview) {
      posthog.set_config({ before_send: () => null });
      // Starting it again doesn't undo this
      return () => posthog.set_config({ before_send: null });
    }
    if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
        persistence: "memory",
        capture_pageview: false,
        capture_pageleave: true,
      });
    }
  }, [isPreview]);

  return <PostHogProvider client={posthog}>{children}</PostHogProvider>;
}
