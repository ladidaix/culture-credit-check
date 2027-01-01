export type KeyLike = { key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean };

/** True for /, Cmd+K, or Ctrl+K. A plain / is ignored while the reporter is typing in a field. */
export function isSearchShortcut(e: KeyLike, typingInField: boolean): boolean {
  if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") return true;
  return e.key === "/" && !typingInField && !e.metaKey && !e.ctrlKey && !e.altKey;
}

export type SearchKeyState = { highlight: number; count: number; hasText: boolean };
export type SearchKeyAction =
  | { type: "highlight"; index: number }
  | { type: "open"; index: number }
  | { type: "clear-highlight" }
  | { type: "clear-text" }
  | { type: "blur" }
  | { type: "none" };

/**
 * What a key does inside the search field. `highlight` is -1 when no result is highlighted.
 * Arrow keys move through results without wrapping, Enter opens only a highlighted result,
 * and Escape steps back: highlight first, then the text, then focus.
 */
export function searchKeyAction(key: string, s: SearchKeyState): SearchKeyAction {
  switch (key) {
    case "ArrowDown":
      if (s.count === 0) return { type: "none" };
      return { type: "highlight", index: Math.min(s.highlight + 1, s.count - 1) };
    case "ArrowUp":
      if (s.highlight < 0) return { type: "none" };
      if (s.highlight === 0) return { type: "clear-highlight" };
      return { type: "highlight", index: s.highlight - 1 };
    case "Enter":
      return s.highlight >= 0 && s.highlight < s.count
        ? { type: "open", index: s.highlight }
        : { type: "none" };
    case "Escape":
      if (s.highlight >= 0) return { type: "clear-highlight" };
      if (s.hasText) return { type: "clear-text" };
      return { type: "blur" };
    default:
      return { type: "none" };
  }
}
