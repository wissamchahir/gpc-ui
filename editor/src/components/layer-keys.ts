import type { KeyboardEvent } from "react";

const RENAME_KEY = "F2";
const CONFIRM_KEY = "Enter";
const RENAME_KEYS: ReadonlySet<string> = new Set([RENAME_KEY, CONFIRM_KEY]);
const REMOVE_KEYS: ReadonlySet<string> = new Set(["Delete", "Backspace"]);
const MOVE_STEPS: Readonly<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

type LayerKeyOptions = {
  isSelected: boolean;
  canRename: boolean;
  index: number | null;
  onRename: () => void;
  onRemove: (() => void) | null;
  onMove: (to: number) => void;
};

export function createLayerKeyHandler(options: LayerKeyOptions) {
  const { isSelected, canRename, index, onRename, onRemove, onMove } = options;
  return (event: KeyboardEvent<HTMLButtonElement>) => {
    const isRenameKey = RENAME_KEYS.has(event.key) && (event.key === RENAME_KEY || isSelected);
    if (isRenameKey && canRename) {
      event.preventDefault();
      onRename();
      return;
    }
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
