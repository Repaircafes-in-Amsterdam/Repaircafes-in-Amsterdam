import { getInputId } from "./localizedFields";

/** The elements around the rows a field is in, from the outside in: content.0.items.2.answer is in 2 rows. */
const getRowIds = (path: string) =>
  [...path.matchAll(/\.(\d+)(?=\.)/g)].map(
    ({ index, 1: row }) =>
      `${path.slice(0, index).replaceAll(".", "-")}-row-${row}`,
  );

/**
 * Goes to the input of a field, and opens the blocks it's in when they're closed. False while it can't get
 * the focus yet: then try again, since every block only shows its fields once it's open and on screen.
 */
export function focusInput(path: string): boolean {
  let row: HTMLElement | null = null;
  for (const id of getRowIds(path)) {
    const next = document.getElementById(id);
    if (!next) break;
    row = next;
    // Only one at a time, what's inside isn't there yet
    if (open(row.querySelector(".collapsible") ?? row.closest(".collapsible")))
      return false;
  }

  const input =
    document.getElementById(getInputId(path)) ??
    // The editor of a rich text has no id
    document.querySelector<HTMLElement>(
      `[data-field-path="${path}"] [contenteditable="true"]`,
    );
  if (!input) {
    row?.scrollIntoView({ block: "center" });
    return false;
  }
  open(input.closest(".collapsible--collapsed"));
  input.focus({ preventScroll: true });
  if (document.activeElement !== input) return false;
  input.scrollIntoView({ block: "center" });
  return true;
}

/** Payload has no other way to open a block from the outside. True when it was closed. */
function open(collapsible: Element | null): boolean {
  if (!collapsible?.classList.contains("collapsible--collapsed")) return false;
  collapsible.querySelector<HTMLElement>(".collapsible__toggle")?.click();
  return true;
}
