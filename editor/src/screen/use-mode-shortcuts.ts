import { useEffect, useEffectEvent } from "react";
import { isTyping } from "../app/is-typing.ts";
import { findModeByKey, type Mode } from "./mode.ts";

export function useModeShortcuts(onChange: (mode: Mode) => void): void {
  const change = useEffectEvent(onChange);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const mode = findModeByKey(event.key);
      if (mode !== null) change(mode);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
