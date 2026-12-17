import type { KeyboardEvent } from "react";

const REMOVE_KEYS: ReadonlySet<string> = new Set(["Delete", "Backspace"]);
const MOVE_STEPS: Readonly<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

type LayerKeyOptions = {
  index: number | null;
  onRemove: (() => void) | null;
  onMove: (to: number) => void;
};

export function createLayerKeyHandler(options: LayerKeyOptions) {
  const { index, onRemove, onMove } = options;
  return (event: KeyboardEvent<HTMLButtonElement>) => {
    if (REMOVE_KEYS.has(event.key) && onRemove !== null) {
      event.preventDefault();
      onRemove();
      return;
    }
    const step = MOVE_STEPS[event.key];
    if (!event.altKey || step === undefined || index === null) return;
    event.preventDefault();
    onMove(index + step);
  };
}
