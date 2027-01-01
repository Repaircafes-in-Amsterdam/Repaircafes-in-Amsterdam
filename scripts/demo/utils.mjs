import { createHash } from "node:crypto";
import path from "node:path";

const PREFIX = "repaircafes_demo_";

/** Every folder, so every worktree, has its own demo database. */
export function getDatabaseName(folder, suffix = "") {
  const name = path
    .basename(folder)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 30);
  // Folders in different places can have the same name
  const hash = createHash("sha256").update(folder).digest("hex").slice(0, 6);
  return `${PREFIX}${name}_${hash}${suffix}`;
}

export const isDemoDatabaseName = (name) =>
  name.startsWith(PREFIX) && /^[a-z0-9_]+$/.test(name);

/** Only a demo database on this computer, never the one with real data. */
export function isDemoDatabase(address = "") {
  const url = URL.parse(address);
  return (
    url?.hostname === "127.0.0.1" &&
    // Options could point to another server
    !url.search &&
    isDemoDatabaseName(url.pathname.slice(1))
  );
}

/**
 * The environment for the demo. Next.js and Payload read .env.local too, also the one of a folder above
 * this one, but never replace what's already set here. That also counts for empty values.
 */
export function getDemoEnv(env, database) {
  if (!isDemoDatabase(database))
    throw new Error("This isn't the address of a demo database");
  return {
    ...env,
    NODE_ENV: "development",
    DATABASE_URL: database,
    DATABASE_URL_UNPOOLED: "",
    LIVE_DATABASE_URL: "",
    PAYLOAD_DROP_DATABASE: "",
    PAYLOAD_SECRET: "only-for-the-demo",
    // Without these emails are only shown in the terminal, see getEmail in cms/environment.ts
    SMTP_HOST: "",
    SMTP_USER: "",
    SMTP_PASSWORD: "",
    VERCEL_ENV: "",
    VERCEL_URL: "",
    VERCEL_BRANCH_URL: "",
    // No analytics
    NEXT_PUBLIC_POSTHOG_KEY: "",
    // Its own folder, so a running `npm run dev` isn't disturbed
    NEXT_DIST_DIR: ".next-demo",
  };
}

/** Where others on the network can find this computer. Without the networks of Docker and virtual machines. */
export const getNetworkAddresses = (interfaces) =>
  Object.entries(interfaces)
    .filter(([name]) => !/^(br-|docker|veth|virbr)/.test(name))
    .flatMap(([, addresses]) => addresses)
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address);
