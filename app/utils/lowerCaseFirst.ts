/** Puts only the first letter in lowercase, so names like "Tuesday" keep their capital. */
export default function lowerCaseFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
