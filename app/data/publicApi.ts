import "server-only";
import { getToday } from "@/cms/utils/today";
import { cached, hasDatabase } from "./database";

type Handler = (
  request: Request,
  args: { params: Promise<{ slug?: string[] }> },
) => Promise<Response>;

/** Something else than a result, like a page that doesn't exist. Thrown, so it isn't cached. */
class ErrorResponse extends Error {
  constructor(
    readonly body: string,
    readonly status: number,
  ) {
    super(`The API responded with ${status}`);
  }
}

const respond = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "application/json" },
  });

// Payload finds the user in one of these. Any cookie counts, that's safer than knowing its name.
const canBeLoggedIn = ({ headers }: Request) =>
  headers.has("Authorization") || headers.has("Cookie");

/**
 * Remembers what Payload's API gives visitors about the Repair Cafés and festivals, so that doesn't
 * need the database either. It's cleared together with the rest, see cached(). Users always get their
 * answer straight from Payload, since they can see more.
 */
export function cachePublicApi(getFromPayload: Handler): Handler {
  const getResult = async (path: string, slug: string[], _day?: string) => {
    // A new request, so nothing of this visitor ends up in what others get
    const request = new Request(new URL(path, "http://localhost"));
    const response = await getFromPayload(request, {
      params: Promise.resolve({ slug }),
    });
    const body = await response.text();
    if (!response.ok) throw new ErrorResponse(body, response.status);
    return body;
  };
  const getCafes = cached("cafes", getResult);
  const getFestivals = cached("festivals", getResult);

  return async (request, args) => {
    const { slug = [] } = await args.params;
    const [collection] = slug;
    if (
      !hasDatabase() ||
      canBeLoggedIn(request) ||
      (collection !== "cafes" && collection !== "festivals")
    )
      return getFromPayload(request, args);

    const { pathname, search } = new URL(request.url);
    const path = pathname + search;
    try {
      return respond(
        collection === "cafes"
          ? // Cafés can start or stop on a date, so the answer can be different every day
            await getCafes(path, slug, getToday().toString())
          : await getFestivals(path, slug),
      );
    } catch (error) {
      if (error instanceof ErrorResponse)
        return respond(error.body, error.status);
      throw error;
    }
  };
}
