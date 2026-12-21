import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "jsdom",
    // Playwright tests live in e2e/ and run with `npm run test:e2e`.
    exclude: ["**/node_modules/**", "e2e/**"],
  },
});
