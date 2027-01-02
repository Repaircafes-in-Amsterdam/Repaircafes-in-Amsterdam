import { BASE_URL } from "@/app/constants";
import type { CollectionWithPages } from "../pagePaths";
import type { LiveDoc } from "./convertLive";

const PAGE_SIZE = 100;
const TIMEOUT = 30_000;

const getReason = (error: unknown): string => {
  if (!(error instanceof Error)) return "unknown error";
  // Of fetch itself, which only says "fetch failed"
  const { cause, message } = error;
  return cause instanceof Error && cause.message
    ? `${message}, ${cause.message}`
    : message;
};

async function fetchPage(
  url: URL,
): Promise<{ docs: LiveDoc[]; hasNextPage: boolean }> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
    if (!response.ok) throw new Error(`it responded with ${response.status}`);
    const result = await response.json();
    if (!Array.isArray(result?.docs))
      throw new Error("the response isn't a list");
    return result;
  } catch (error) {
    throw new Error(`Couldn't get ${url}: ${getReason(error)}`, {
      cause: error,
    });
  }
}

/** Everything visitors of the live website can see of a collection, in all languages. */
export async function fetchLive(
  collection: CollectionWithPages,
): Promise<LiveDoc[]> {
  const docs: LiveDoc[] = [];
  for (let page = 1; ; page++) {
    const url = new URL(`/api/${collection}`, BASE_URL);
    url.search = new URLSearchParams({
      depth: "0",
      limit: String(PAGE_SIZE),
      locale: "all",
      page: String(page),
      // So something that's renamed meanwhile doesn't move to another page
      sort: "id",
    }).toString();
    const result = await fetchPage(url);
    docs.push(...result.docs);
    if (!result.hasNextPage) return docs;
  }
}
