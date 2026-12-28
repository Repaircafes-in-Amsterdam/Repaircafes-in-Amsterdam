/** Goes to an input, and opens the block it's in when that's closed. False while it can't get the focus yet. */
export function focusInput(id: string): boolean {
  const input = document.getElementById(id);
  if (!input) return false;
  // Payload has no other way to open a block from the outside
  input
    .closest(".collapsible--collapsed")
    ?.querySelector<HTMLElement>(".collapsible__toggle")
    ?.click();
  input.focus({ preventScroll: true });
  if (document.activeElement !== input) return false;
  input.scrollIntoView({ block: "center" });
  return true;
}
