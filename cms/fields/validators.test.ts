import type { TextFieldSingleValidation } from "payload";
import { describe, expect, it } from "vitest";
import {
  atLeastOne,
  endTime,
  facebook,
  instagram,
  menuLink,
  orgPage,
  pageSlug,
  postcode,
  textLink,
  time,
  url,
  withSibling,
  youTubeLink,
} from "./validators";

type Options = Parameters<TextFieldSingleValidation>[1];

const options = ({ required = true, startTime = "10:00" } = {}) =>
  ({
    required,
    siblingData: { startTime },
    req: { i18n: { language: "en" }, t: (key: string) => key },
  }) as unknown as Options;

describe("atLeastOne", () => {
  const validate = atLeastOne("Voeg er één toe", "Add one");
  const run = (value: unknown) =>
    validate(
      value as Parameters<typeof validate>[0],
      options() as unknown as Parameters<typeof validate>[1],
    );

  // The admin only has the number of rows
  it.each([[[{}]], [1], [2]])("accepts %j", (value) => {
    expect(run(value)).toBe(true);
  });

  it.each([[[]], [0], [undefined], [null]])("refuses %j", (value) => {
    expect(run(value)).toBe("Add one");
  });
});

describe("time", () => {
  it.each(["00:00", "09:30", "9:30", "9.30", "23:59"])(
    "accepts %s",
    (value) => {
      expect(time(value, options())).toBe(true);
    },
  );

  it.each(["24:00", "10:60", "half tien"])("refuses %s", (value) => {
    expect(time(value, options())).toBe("Enter a time like 9:30");
  });

  it("can only be empty when it isn't required", () => {
    expect(time("", options({ required: false }))).toBe(true);
    expect(time("", options())).toBe("validation:required");
  });
});

describe("endTime", () => {
  it("has to be after the start time", () => {
    expect(endTime("12:00", options())).toBe(true);
    expect(endTime("10:00", options())).toMatch(/after the start/);
    expect(endTime("09:00", options())).toMatch(/after the start/);
    // Not compared as text before they're corrected
    expect(endTime("9:00", options())).toMatch(/after the start/);
    expect(endTime("10:00", options({ startTime: "9:30" }))).toBe(true);
  });
});

describe("withSibling", () => {
  const validate = withSibling("startTime", endTime);

  it("needs both times or neither", () => {
    const optional = { required: false };
    expect(validate("", options(optional))).toMatch(/both/);
    expect(validate("", options({ ...optional, startTime: "" }))).toBe(true);
    expect(validate("12:00", options(optional))).toBe(true);
  });

  it("still checks the time itself", () => {
    expect(validate("09:00", options())).toMatch(/after the start/);
  });
});

describe("postcode", () => {
  it.each(["1012 AB", "1012AB", "1012 ab"])("accepts %s", (value) => {
    expect(postcode(value, options())).toBe(true);
  });

  it("refuses anything else", () => {
    expect(postcode("1012", options())).toBe("Enter a postcode like 1012 AB");
    expect(postcode("Amsterdam", options())).toMatch(/postcode/);
  });
});

describe("url", () => {
  it.each([
    "https://example.com/a?b=c",
    "http://example.com",
    "https://www.facebook.com/profile.php?id=1",
    "example.com",
  ])("accepts %s", (value) => {
    expect(url(value, options())).toBe(true);
  });

  it.each([
    "@example",
    "javascript:alert(1)",
    "https://",
    "https://example",
    "https://example.com https://example.org",
  ])("refuses %s", (value) => {
    expect(url(value, options())).toMatch(/like https/);
  });

  it("can only be empty when it isn't required", () => {
    expect(url("", options({ required: false }))).toBe(true);
    expect(url("", options())).toBe("validation:required");
  });
});

describe("instagram and facebook", () => {
  it("accept pages on their own site", () => {
    expect(instagram("https://instagram.com/example", options())).toBe(true);
    expect(instagram("https://www.instagram.com/a.b/", options())).toBe(true);
    expect(instagram("instagram.com/example", options())).toBe(true);
    expect(
      facebook("https://www.facebook.com/profile.php?id=1", options()),
    ).toBe(true);
    expect(facebook("https://m.facebook.com/groups/1/", options())).toBe(true);
  });

  it.each([
    "https://example.com/instagram.com",
    "https://notinstagram.com/example",
    "https://instagram.com.example.org/example",
    "https://www.facebook.com/example",
    "https://www.instagram.com/",
    "@example",
  ])("instagram refuses %s", (value) => {
    expect(instagram(value, options())).toBe("Enter a link to Instagram");
  });

  it("facebook refuses other sites", () => {
    expect(facebook("https://www.instagram.com/example", options())).toBe(
      "Enter a link to Facebook",
    );
  });

  it("can be empty", () => {
    expect(instagram("", options({ required: false }))).toBe(true);
  });
});

describe("orgPage", () => {
  it.each([
    "https://www.repaircafe.org/cafe/repair-cafe-diemen",
    "https://www.repaircafe.org/en/cafe/repair-cafe-diemen/",
    "www.repaircafe.org/cafe/repair-cafe-diemen",
  ])("accepts %s", (value) => {
    expect(orgPage(value, options())).toBe(true);
  });

  it.each([
    "https://www.repaircafe.org/",
    "https://www.repaircafe.org/cafe/",
    "https://example.com/cafe/repair-cafe-diemen",
  ])("refuses %s", (value) => {
    expect(orgPage(value, options())).toMatch(/café's page/);
  });

  it("can be empty", () => {
    expect(orgPage(null, options({ required: false }))).toBe(true);
  });
});

describe("youTubeLink", () => {
  it("needs the link to a video", () => {
    const link = "https://www.youtube.com/watch?v=xPXX7aFAVdY";
    expect(youTubeLink(link, options())).toBe(true);
    for (const value of ["https://www.youtube.com/", "https://vimeo.com/1"])
      expect(youTubeLink(value, options())).toBe(
        "Enter the link to a video on YouTube",
      );
    expect(youTubeLink("", options())).toBe("validation:required");
  });
});

describe("textLink", () => {
  it.each([
    "https://example.com/page",
    "mailto:info@example.com",
    "tel:+31-20-1234567",
    "/map",
  ])("accepts %s", (value) => {
    expect(textLink(value, options())).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,a",
    "//example.com",
    "example.com",
    "mailto:info",
  ])("refuses %s", (value) => {
    expect(textLink(value, options())).toBe(
      "Enter a link like https://name.com or mailto:info@name.com",
    );
  });

  it("isn't used when something is chosen from a list", () => {
    const internal = {
      ...options(),
      siblingData: { linkType: "internal" },
    } as Options;
    expect(textLink("", internal)).toBe(true);
    expect(textLink("", options())).toBe("validation:required");
  });
});

describe("menuLink", () => {
  it.each([
    "/",
    "/map",
    "/english",
    "/events?district=Noord",
    "https://example.com/en",
    "example.com",
  ])("accepts %s", (value) => {
    expect(menuLink(value, options())).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "//example.com",
    "/\\example.com",
    "map",
    "/a b",
    "mailto:info@example.com",
  ])("refuses %s", (value) => {
    expect(menuLink(value, options())).toBe(
      "Enter a link like https://name.com or /map",
    );
  });

  it.each(["/en", "/en/map", "/en?a", "/nl/map"])(
    "refuses the language in %s",
    (value) => {
      expect(menuLink(value, options())).toMatch(/^Leave out \/(en|nl) /);
    },
  );
});

describe("pageSlug", () => {
  it("refuses what the website already uses, and other characters", () => {
    expect(pageSlug("about", options())).toBe(true);
    expect(pageSlug("join-as-boardmember", options())).toBe(true);
    for (const slug of ["map", "en", "admin"])
      expect(pageSlug(slug, options())).toBe(
        `The website already has another page at /${slug}`,
      );
    for (const slug of ["About", "a b", "a/b", "-a", "a.xml"])
      expect(pageSlug(slug, options())).toBe(
        "Only use lowercase letters, numbers and hyphens",
      );
  });
});
