import { useEffect } from "react";
import { isTyping } from "../app/is-typing.ts";

const SEARCH_KEY = "k";
const SLASH_KEY = "/";

const isShortcut = (event: KeyboardEvent): boolean =>
  (event.key === SEARCH_KEY && (event.metaKey || event.ctrlKey)) ||
  (event.key === SLASH_KEY && !isTyping(event.target));

export function usePaletteShortcut(open: () => void): void {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (!isShortcut(event)) return;
      event.preventDefault();
      open();
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [open]);
}
