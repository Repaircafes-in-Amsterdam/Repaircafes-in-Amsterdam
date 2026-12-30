import { expect, it } from "vitest";
import { getYouTubeId } from "./youtube";

const ID = "xPXX7aFAVdY";

it.each([
  `https://www.youtube.com/watch?v=${ID}`,
  `https://m.youtube.com/watch?app=desktop&v=${ID}&t=10s`,
  ` https://youtu.be/${ID}?si=abc `,
  `https://www.youtube.com/embed/${ID}`,
  `https://www.youtube-nocookie.com/embed/${ID}`,
  `https://youtube.com/shorts/${ID}`,
])("finds the video of %s", (link) => {
  expect(getYouTubeId(link)).toBe(ID);
});

it.each([
  "",
  ID,
  "https://www.youtube.com/",
  "https://www.youtube.com/@channel",
  "https://www.youtube.com/watch?v=short",
  `https://example.com/watch?v=${ID}`,
  `https://youtube.com.example.com/watch?v=${ID}`,
  `javascript:"https://youtu.be/${ID}"`,
])("finds nothing in %j", (link) => {
  expect(getYouTubeId(link)).toBeUndefined();
});
