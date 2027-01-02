const SITE = "https://repaircafe.amsterdam";

/**
 * Everything of a collection ("cafes" or "festivals") that's on the website, from the public API. See
 * cms/payload-types.ts for the fields, texts are per language, like { nl, en }.
 * Throws when something is off, so the health check never marks findings as solved and the mailing never
 * skips recipients because of missing data.
 */
export default async function fetchPublished(collection) {
  const url = `${SITE}/api/${collection}?limit=0&depth=0&locale=all`;
  const fail = (reason, cause) => {
    throw new Error(`Couldn't get the ${collection} from ${url}: ${reason}`, {
      cause,
    });
  };

  let response, result;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  } catch (error) {
    fail(error.cause?.code ?? error.name, error);
  }
  if (!response.ok) fail(`HTTP ${response.status}`);
  try {
    result = await response.json();
  } catch (error) {
    fail("the response isn't JSON", error);
  }
  if (!result?.docs?.length) fail("it returned nothing");
  if (result.docs.length !== result.totalDocs)
    fail(`it returned ${result.docs.length} of ${result.totalDocs}`);
  return result.docs;
}
