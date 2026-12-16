import { useEffect } from "react";

const SEARCH_KEY = "k";
const SLASH_KEY = "/";

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement ||
  (target instanceof HTMLElement && target.isContentEditable);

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
