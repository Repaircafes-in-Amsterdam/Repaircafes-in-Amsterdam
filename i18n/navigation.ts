import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Lightweight wrappers around Next.js' navigation APIs
// that will consider the routing configuration.
// Kept apart from routing.ts, so that the proxy and route handlers that only
// need `routing` don't pull in the request config (which reads root params).
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
