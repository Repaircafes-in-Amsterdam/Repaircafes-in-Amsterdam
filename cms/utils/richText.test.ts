import { expect, it } from "vitest";
import {
  bold,
  cafeCount,
  heading,
  lineBreak,
  link,
  list,
  paragraph,
  richText,
} from "../pageContents/richText";
import { isFilledIn } from "./localizedFields";
import { getRichTextWords, isRichText } from "./richText";

it("gets all words on one line", () => {
  const text = richText(
    heading("Heading"),
    paragraph("Some ", bold("bold"), " words", lineBreak, "and more"),
    list(["one ", link("link", "https://example.com")], ["two"]),
  );
  expect(getRichTextWords(text)).toBe(
    "Heading Some bold words and more one link two",
  );
});

it("only sees something with words as filled in", () => {
  // What the editor leaves when everything is removed
  for (const text of [
    richText(),
    richText(paragraph()),
    richText(paragraph(" ")),
  ])
    expect(isFilledIn(text)).toBe(false);
  expect(isFilledIn(richText(paragraph("a")))).toBe(true);
  expect(isFilledIn(richText(paragraph(cafeCount)))).toBe(true);
});

it("recognizes a rich text", () => {
  expect(isRichText(richText())).toBe(true);
  for (const value of ["root", null, undefined, { nl: "a" }])
    expect(isRichText(value)).toBe(false);
});
