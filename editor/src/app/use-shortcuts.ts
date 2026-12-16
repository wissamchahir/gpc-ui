import { useEffect, useEffectEvent } from "react";
import { findShortcut, type ShortcutName } from "./shortcuts.ts";

export type ShortcutActions = Readonly<Record<ShortcutName, () => void>>;

export function useShortcuts(actions: ShortcutActions): void {
  const run = useEffectEvent((name: ShortcutName) => actions[name]());
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey) return;
      const name = findShortcut(event.key.toLowerCase(), event.shiftKey);
      if (name === null) return;
      event.preventDefault();
      run(name);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
