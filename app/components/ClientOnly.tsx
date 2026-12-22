"use client";
import { ReactNode, useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Shows the fallback in the server-rendered HTML and the children once the page is hydrated.
// Meant for parts that read the search params, but aren't worth rendering on the server for each
// request: with Suspense instead, every page that contains them needs a function call per visit.
export default function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const isHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return isHydrated ? children : fallback;
}
