import { useEffect, useEffectEvent } from "react";

export type ShortcutActions = {
  readonly undo: () => void;
  readonly redo: () => void;
  readonly save: () => void;
  readonly open: () => void;
};

type ShortcutName = keyof ShortcutActions;

function findShortcut(event: KeyboardEvent): ShortcutName | null {
  if (!event.metaKey && !event.ctrlKey) return null;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y") return "redo";
  if (key === "s") return "save";
  if (key === "o") return "open";
  return null;
}

export function useShortcuts(actions: ShortcutActions): void {
  const run = useEffectEvent((name: ShortcutName) => actions[name]());
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      const name = findShortcut(event);
      if (name === null) return;
      event.preventDefault();
      run(name);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
