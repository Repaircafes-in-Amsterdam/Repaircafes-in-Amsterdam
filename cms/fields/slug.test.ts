import { expect, it } from "vitest";
import { validateSlug } from "./slug";

type Options = Parameters<typeof validateSlug>[1];

const options = (event: Options["event"]) =>
  ({
    event,
    required: true,
    req: { payload: { config: {} }, t: (key: string) => key },
  }) as unknown as Options;

it("can be empty while editing, since it's generated when saving", () => {
  expect(validateSlug("", options("onChange"))).toBe(true);
  expect(validateSlug(undefined, options("onChange"))).toBe(true);
});

it("is required when saving", () => {
  expect(validateSlug("", options("submit"))).toBe("validation:required");
  expect(validateSlug("de-hoek", options("submit"))).toBe(true);
});
