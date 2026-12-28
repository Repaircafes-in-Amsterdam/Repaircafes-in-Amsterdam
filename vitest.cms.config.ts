import path from "node:path";
import { defineConfig } from "vitest/config";

// The tests of the CMS that need a database: `npm run test:cms`.
// They empty it first, so this is always the separate test database of
// docker-compose.yml, whatever DATABASE_URL is. Payload creates it.
const port = process.env.POSTGRES_PORT || 5433;
const testDatabase = `postgresql://repaircafes:repaircafes@127.0.0.1:${port}/repaircafes_test`;

export default defineConfig({
  resolve: {
    alias: {
      "@payload-config": path.resolve(import.meta.dirname, "payload.config.ts"),
      // Next.js handles this import itself, outside of Next.js it needs a stand-in.
      "server-only": "next/dist/compiled/server-only/empty.js",
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
  test: {
    environment: "node",
    include: ["cms/**/*.cms.test.ts"],
    // They share a database
    fileParallelism: false,
    env: {
      DATABASE_URL: testDatabase,
      PAYLOAD_SECRET: "only-for-tests",
      PAYLOAD_DROP_DATABASE: "true",
    },
  },
});
