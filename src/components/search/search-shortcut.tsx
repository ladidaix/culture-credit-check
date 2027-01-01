import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { isSearchShortcut } from "@/lib/search-keys";

export const SEARCH_INPUT_ID = "record-search";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function focusSearch(): boolean {
  const el = document.getElementById(SEARCH_INPUT_ID);
  if (!(el instanceof HTMLInputElement)) return false;
  el.focus();
  el.select();
  return true;
}

/** Listens on every page: /, Cmd+K, or Ctrl+K puts the cursor in the search field. */
export function SearchShortcut() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !isSearchShortcut(event, isTypingTarget(event.target))) return;
      event.preventDefault();
      if (focusSearch()) return;
      // Not on the search page: go there, then focus once the field exists.
      void navigate({
        to: "/",
        search: (prev) => ({ ...prev, record: undefined, demo: undefined }),
      }).then(() => {
        let tries = 0;
        const attempt = () => {
          if (focusSearch() || tries++ > 60) return;
          requestAnimationFrame(attempt);
        };
        attempt();
      });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navigate]);
  return null;
}
