import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
      // Next.js handles this import itself, outside of Next.js it needs a stand-in.
      "server-only": "next/dist/compiled/server-only/empty.js",
    },
  },
  test: {
    environment: "jsdom",
    // Its import of "next/server" only works through Vite, for proxy.test.ts
    server: { deps: { inline: ["next-intl"] } },
    // Playwright tests live in e2e/ and run with `npm run test:e2e`.
    // .claude/ can hold git worktrees of agent sessions: copies of the repo with their own tests.
    // *.cms.test.ts need a database, they run with `npm run test:cms`.
    exclude: ["**/node_modules/**", "e2e/**", ".claude/**", "**/*.cms.test.ts"],
  },
});
