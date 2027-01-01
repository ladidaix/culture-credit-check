import { describe, expect, it } from "vitest";
import { isSearchShortcut, searchKeyAction } from "@/lib/search-keys";

describe("search shortcut", () => {
  it("opens search with /, Cmd+K, or Ctrl+K", () => {
    expect(isSearchShortcut({ key: "/" }, false)).toBe(true);
    expect(isSearchShortcut({ key: "k", metaKey: true }, false)).toBe(true);
    expect(isSearchShortcut({ key: "K", ctrlKey: true }, false)).toBe(true);
  });
  it("ignores a plain / while typing in a field, but Cmd+K and Ctrl+K still work there", () => {
    expect(isSearchShortcut({ key: "/" }, true)).toBe(false);
    expect(isSearchShortcut({ key: "k", ctrlKey: true }, true)).toBe(true);
    expect(isSearchShortcut({ key: "k" }, false)).toBe(false);
  });
});

describe("keys inside the search field", () => {
  const base = { highlight: -1, count: 3, hasText: true };
  it("moves through results with the arrow keys without wrapping", () => {
    expect(searchKeyAction("ArrowDown", base)).toEqual({ type: "highlight", index: 0 });
    expect(searchKeyAction("ArrowDown", { ...base, highlight: 2 })).toEqual({
      type: "highlight",
      index: 2,
    });
    expect(searchKeyAction("ArrowUp", { ...base, highlight: 2 })).toEqual({
      type: "highlight",
      index: 1,
    });
    expect(searchKeyAction("ArrowUp", { ...base, highlight: 0 })).toEqual({
      type: "clear-highlight",
    });
  });
  it("opens only a highlighted record on Enter, never a guessed first match", () => {
    expect(searchKeyAction("Enter", { ...base, highlight: 1 })).toEqual({ type: "open", index: 1 });
    expect(searchKeyAction("Enter", base)).toEqual({ type: "none" });
    expect(searchKeyAction("ArrowDown", { ...base, count: 0 })).toEqual({ type: "none" });
  });
  it("steps back on Escape: highlight, then text, then focus", () => {
    expect(searchKeyAction("Escape", { ...base, highlight: 1 })).toEqual({
      type: "clear-highlight",
    });
    expect(searchKeyAction("Escape", base)).toEqual({ type: "clear-text" });
    expect(searchKeyAction("Escape", { ...base, hasText: false })).toEqual({ type: "blur" });
  });
});
