import { beforeEach, describe, expect, it, vi } from "vitest";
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
  expect(focusInput("closedText")).toBe(true);
  expect(onToggle).toHaveBeenCalledOnce();
  expect(document.activeElement?.id).toBe("field-closedText");
});

it("leaves a block that's already open alone", () => {
  render("open");
  expect(focusInput("closedText")).toBe(true);
  expect(onToggle).not.toHaveBeenCalled();
});

it("says when the input isn't there yet", () => {
  render("open");
  expect(focusInput("moreInfo")).toBe(false);
});

describe("within a block", () => {
  // Like Payload: what's in a row only appears once it's open
  const addRow = (
    parent: Element,
    id: string,
    onOpen: (row: Element) => void,
  ) => {
    const row = document.createElement("div");
    row.id = id;
    row.innerHTML = `
      <div class="collapsible collapsible--collapsed">
        <button class="collapsible__toggle"></button>
        <div class="content"></div>
      </div>`;
    row.querySelector("button")!.addEventListener("click", () => {
      row
        .querySelector(".collapsible")!
        .classList.replace("collapsible--collapsed", "collapsible--open");
      onOpen(row.querySelector(".content")!);
    });
    parent.append(row);
  };

  it("opens its rows one at a time", () => {
    document.body.innerHTML = "";
    addRow(document.body, "content-row-1", (block) => {
      addRow(block, "content-1-items-row-0", () => {});
      addRow(block, "content-1-items-row-2", (item) => {
        item.innerHTML = `
          <div data-field-path="content.1.items.2.answer">
            <div contenteditable="true" tabindex="0"></div>
          </div>`;
      });
    });
    const path = "content.1.items.2.answer";
    expect(focusInput(path)).toBe(false);
    expect(focusInput(path)).toBe(false);
    expect(focusInput(path)).toBe(true);
    expect(document.activeElement?.closest("[data-field-path]")).toBeTruthy();
    // The other question stays closed
    expect(
      document.querySelector("#content-1-items-row-0 .collapsible--collapsed"),
    ).toBeTruthy();
  });

  it("scrolls to the row while its fields aren't there yet", () => {
    document.body.innerHTML = `<div id="content-row-0"></div>`;
    expect(focusInput("content.0.text")).toBe(false);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();
  });
});
