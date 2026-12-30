/**
 * The id of a video, from any kind of link to it: www.youtube.com/watch?v=…, youtu.be/… and the ones of
 * embedded videos and shorts. Undefined for other links.
 */
export function getYouTubeId(link: string): string | undefined {
  const url = URL.parse(link.trim());
  if (!url || !/^https?:$/.test(url.protocol)) return;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").slice(1);
  let id: string | null | undefined;
  if (host === "youtu.be") id = first;
  else if (host === "youtube.com" || host === "youtube-nocookie.com")
    id = ["embed", "shorts", "live"].includes(first)
      ? second
      : first === "watch"
        ? url.searchParams.get("v")
        : undefined;
  return id && /^[\w-]{11}$/.test(id) ? id : undefined;
}
