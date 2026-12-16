import type { ScreenKey } from "../catalog/kinds.ts";
import { duplicate, move, remove } from "./arrange.ts";
import { createHistory, record, redo, undo, type History, type Merge } from "./history.ts";
import {
  insertItem,
  insertScreen,
  type Insertion,
  type InsertionPoint,
  type NewItemKey,
} from "./insert.ts";
import type { Json } from "./json.ts";
import type { MenuFile } from "./menu-file.ts";
import { formatPath, readAt, type Path } from "./path.ts";
import { rename, setOption } from "./rename.ts";

export type Selection =
  | { readonly kind: "none" }
  | { readonly kind: "selected"; readonly path: Path }
  | { readonly kind: "added"; readonly path: Path };

export type EditorState = { readonly history: History; readonly selection: Selection };

export type EditorAction =
  | { readonly kind: "select"; readonly path: Path | null }
  | { readonly kind: "add-screen"; readonly key: ScreenKey }
  | { readonly kind: "add-item"; readonly key: NewItemKey; readonly point: InsertionPoint }
  | { readonly kind: "remove"; readonly path: Path }
  | { readonly kind: "duplicate"; readonly path: Path }
  | { readonly kind: "move"; readonly path: Path; readonly to: number }
  | { readonly kind: "rename"; readonly path: Path; readonly name: string; readonly at: number }
  | {
      readonly kind: "set-option";
      readonly path: Path;
      readonly key: string;
      readonly value: Json | undefined;
      readonly at: number;
    }
  | { readonly kind: "replace"; readonly file: MenuFile }
  | { readonly kind: "undo" }
  | { readonly kind: "redo" };

const NO_SELECTION: Selection = { kind: "none" };

export const createEditorState = (file: MenuFile): EditorState => ({
  history: createHistory(file),
  selection: NO_SELECTION,
});

export const selectedPath = (selection: Selection): Path | null =>
  selection.kind === "none" ? null : selection.path;

const select = (path: Path | null): Selection =>
  path === null ? NO_SELECTION : { kind: "selected", path };

function keepValidSelection(selection: Selection, file: MenuFile): Selection {
  const path = selectedPath(selection);
  return path !== null && readAt(file, path) === undefined ? NO_SELECTION : selection;
}

function commit(
  state: EditorState,
  file: MenuFile,
  selection: Selection,
  merge: Merge | null,
): EditorState {
  const history = record(state.history, file, merge);
  return { history, selection: keepValidSelection(selection, history.present) };
}

const commitInsertion = (
  state: EditorState,
  insertion: Insertion,
  selection: Selection,
): EditorState => commit(state, insertion.file, selection, null);

const travel = (state: EditorState, history: History): EditorState => ({
  history,
  selection: keepValidSelection(state.selection, history.present),
});

export function reduceEditor(state: EditorState, action: EditorAction): EditorState {
  const file = state.history.present;
  switch (action.kind) {
    case "select":
      return { ...state, selection: select(action.path) };
    case "add-screen": {
      const insertion = insertScreen(file, action.key);
      return commitInsertion(state, insertion, { kind: "added", path: insertion.path });
    }
    case "add-item": {
      const insertion = insertItem(file, action.key, action.point);
      return commitInsertion(state, insertion, { kind: "added", path: insertion.path });
    }
    case "remove":
      return commit(state, remove(file, action.path), NO_SELECTION, null);
    case "duplicate": {
      const insertion = duplicate(file, action.path);
      return commitInsertion(state, insertion, select(insertion.path));
    }
    case "move": {
      const insertion = move(file, action.path, action.to);
      return commitInsertion(state, insertion, select(insertion.path));
    }
    case "rename":
      return commit(state, rename(file, action.path, action.name), state.selection, {
        key: `rename:${formatPath(action.path)}`,
        at: action.at,
      });
    case "set-option":
      return commit(
        state,
        setOption(file, action.path, action.key, action.value),
        state.selection,
        {
          key: `option:${formatPath(action.path)}:${action.key}`,
          at: action.at,
        },
      );
    case "replace":
      return commit(state, action.file, NO_SELECTION, null);
    case "undo":
      return travel(state, undo(state.history));
    case "redo":
      return travel(state, redo(state.history));
    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
