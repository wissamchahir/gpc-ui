import type { MenuFile } from "./menu-file.ts";

const MERGE_MILLISECONDS = 800;

export type Merge = { readonly key: string; readonly timestamp: number };

export type History = {
  readonly past: readonly MenuFile[];
  readonly present: MenuFile;
  readonly future: readonly MenuFile[];
  readonly lastMerge: Merge | null;
};

export const createHistory = (present: MenuFile): History => ({
  past: [],
  present,
  future: [],
  lastMerge: null,
});

const canMerge = (previous: Merge | null, next: Merge | null): boolean =>
  previous !== null &&
  next !== null &&
  previous.key === next.key &&
  next.timestamp - previous.timestamp < MERGE_MILLISECONDS;

export function record(history: History, present: MenuFile, merge: Merge | null): History {
  if (present === history.present) return history;
  return {
    past: canMerge(history.lastMerge, merge) ? history.past : [...history.past, history.present],
    present,
    future: [],
    lastMerge: merge,
  };
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    lastMerge: null,
  };
}

export function redo(history: History): History {
  const [next, ...rest] = history.future;
  if (next === undefined) return history;
  return { past: [...history.past, history.present], present: next, future: rest, lastMerge: null };
}
