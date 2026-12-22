// Next.js bundling breaks maplibre-gl's default worker URL resolution (import.meta.url), so this script copies the worker script so it can be self-hosted.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const dist = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve("maplibre-gl/package.json"),
  ),
  "dist",
);
const dest = path.join(process.cwd(), "public", "maplibre");

mkdirSync(dest, { recursive: true });
// Since maplibre-gl 6.22 the worker is self-contained (there used to be a separate maplibre-gl-shared.mjs).
for (const file of ["maplibre-gl-worker.mjs"]) {
  copyFileSync(path.join(dist, file), path.join(dest, file));
}
