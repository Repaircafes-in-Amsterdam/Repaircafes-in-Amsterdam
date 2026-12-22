import { preloadModule } from "react-dom";

// Next.js bundling breaks maplibre-gl's default worker URL resolution (import.meta.url), so it's self-hosted,
// see scripts/copy-maplibre-worker.mjs.
export const MAP_WORKER_URL = "/maplibre/maplibre-gl-worker.mjs";

// Hints the browser to fetch MapLibre's worker module before the map JS requests it. Call it while
// rendering a client component that shows a map: a <link> in a server component would also be
// applied when another page prefetches that route, fetching the worker on pages without a map.
export function preloadMapWorker() {
  preloadModule(MAP_WORKER_URL);
}
