import { describe, expect, it } from "vitest";
import { bold, link, paragraph, richText } from "../pageContents/richText";
import { getOutdatedLocale } from "./outdatedTranslation";

const published = { nl: "Elke dinsdag", en: "Every Tuesday" };
const getOutdated = (texts: object, from: object | undefined = published) =>
  getOutdatedLocale(["nl", "en"], { ...published, ...texts }, { ...from });

describe("getOutdatedLocale", () => {
  it("is the language that didn't change", () => {
    expect(getOutdated({ nl: "Elke woensdag" })).toBe("en");
    expect(getOutdated({ en: "Every Wednesday" })).toBe("nl");
  });

  it("is none when both or neither changed", () => {
    expect(getOutdated({})).toBeUndefined();
    expect(
      getOutdated({ nl: "Elke woensdag", en: "Every Wednesday" }),
    ).toBeUndefined();
  });

  it("ignores spaces and capitals", () => {
    expect(getOutdated({ nl: " elke  Dinsdag\n" })).toBeUndefined();
  });

  it("is none when a text is or was missing", () => {
    expect(getOutdated({ nl: "" })).toBeUndefined();
    expect(getOutdated({ nl: "Nieuw" }, {})).toBeUndefined();
    expect(getOutdated({}, { nl: "Elke dinsdag", en: null })).toBeUndefined();
  });

  it("looks at the words and links of a rich text, not at its formatting", () => {
    const text = (...content: Parameters<typeof paragraph>) =>
      richText(paragraph(...content));
    const before = {
      nl: text("Zie ", link("hier", "/map")),
      en: text("See ", link("here", "/map")),
    };
    const getOutdatedText = (nl: unknown) =>
      getOutdated({ ...before, nl }, before);
    expect(
      getOutdatedText(text(bold("Zie "), link("hier", "/map"))),
    ).toBeUndefined();
    expect(getOutdatedText(text("Kijk ", link("hier", "/map")))).toBe("en");
    expect(getOutdatedText(text("Zie ", link("hier", "/about")))).toBe("en");
    // Capitals matter in an address, but not in its words
    expect(getOutdatedText(text("Zie ", link("hier", "/Map")))).toBe("en");
    expect(getOutdatedText(text("Zie ", link("Hier", "/map")))).toBeUndefined();
    // On other words
    expect(getOutdatedText(text(link("Zie", "/map"), " hier"))).toBe("en");
  });
});
