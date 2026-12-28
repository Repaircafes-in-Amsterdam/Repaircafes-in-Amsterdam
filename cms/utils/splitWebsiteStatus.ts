/**
 * Splits what describeWebsiteStatus returns into yes or no and what's special about it, for the icon
 * and the text in the list. Not being published is what "no" usually means, so that has no note.
 */
export function splitWebsiteStatus(status: string): {
  isOnWebsite: boolean;
  note: string;
} {
  const [answer] = status.split(/[ ,]/, 1);
  const note = status
    .slice(answer.length)
    .replace(/^, /, "")
    // Only when it's all there is, not after a date
    .replace(/^ \((.*)\)$/, "$1");
  return {
    isOnWebsite: answer === "Ja" || answer === "Yes",
    note: /^(niet gepubliceerd|not published)$/.test(note) ? "" : note,
  };
}
