export type ShortcutName = "undo" | "redo" | "save" | "open";

type Shortcut = { readonly key: string; readonly hasShift: boolean };

const SHORTCUTS: Readonly<Record<ShortcutName, Shortcut>> = {
  undo: { key: "z", hasShift: false },
  redo: { key: "z", hasShift: true },
  save: { key: "s", hasShift: false },
  open: { key: "o", hasShift: false },
};

const REDO_ALTERNATE_KEY = "y";

const SHORTCUT_NAMES = Object.keys(SHORTCUTS).filter(
  (name): name is ShortcutName => name in SHORTCUTS,
);

export function findShortcut(key: string, hasShift: boolean): ShortcutName | null {
  if (key === REDO_ALTERNATE_KEY) return "redo";
  const matches = SHORTCUT_NAMES.filter((name) => SHORTCUTS[name].key === key);
  return matches.find((name) => SHORTCUTS[name].hasShift === hasShift) ?? matches[0] ?? null;
}

export function formatShortcutHint(name: ShortcutName): string {
  const { key, hasShift } = SHORTCUTS[name];
  return `${hasShift ? "⇧" : ""}⌘${key.toUpperCase()}`;
}
