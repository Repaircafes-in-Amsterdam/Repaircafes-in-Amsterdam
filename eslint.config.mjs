import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import i18next from "eslint-plugin-i18next";

export default defineConfig([
  ...nextVitals,
  i18next.configs["flat/recommended"],
  globalIgnores([
    ".next/**",
    ".next-*/**",
    ".claude/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/**",
    "lighthouse/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);
