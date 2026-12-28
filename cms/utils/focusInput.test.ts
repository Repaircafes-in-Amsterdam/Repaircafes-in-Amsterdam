import { beforeEach, expect, it, vi } from "vitest";
import { focusInput } from "./focusInput";

const onToggle = vi.fn();

function render(state: "collapsed" | "open") {
  document.body.innerHTML = `
    <div class="collapsible collapsible--${state}">
      <button class="collapsible__toggle"></button>
      <textarea id="field-closedText"></textarea>
    </div>`;
  document.querySelector("button")!.addEventListener("click", onToggle);
}

beforeEach(() => {
  onToggle.mockClear();
  // jsdom doesn't have this
  Element.prototype.scrollIntoView = vi.fn();
});

it("opens the block of the input when that's closed", () => {
  render("collapsed");
  expect(focusInput("field-closedText")).toBe(true);
  expect(onToggle).toHaveBeenCalledOnce();
  expect(document.activeElement?.id).toBe("field-closedText");
});

it("leaves a block that's already open alone", () => {
  render("open");
  expect(focusInput("field-closedText")).toBe(true);
  expect(onToggle).not.toHaveBeenCalled();
});

it("says when the input isn't there yet", () => {
  render("open");
  expect(focusInput("field-moreInfo")).toBe(false);
});
