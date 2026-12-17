import type { Placement } from "gpc-ui/generator/canvas/place.ts";
import { insertPart } from "../canvas/insert.ts";
import { movePart } from "../canvas/move.ts";
import type { Point } from "../screen/layout.ts";
import type { PartKind } from "../canvas/templates.ts";
import { findScreenKind, type ScreenKey } from "../catalog/kinds.ts";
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
import { hasCanvas, type MenuFile } from "./menu-file.ts";
import { formatPath, readAt, type Path } from "./path.ts";
import { rename } from "./rename.ts";
import { setOption } from "./set-option.ts";
import { setOptions, type OptionChanges } from "./set-options.ts";
import { setReference } from "./set-reference.ts";

export type EditorSelection =
  | { readonly kind: "none" }
  | { readonly kind: "selected"; readonly path: Path }
  | { readonly kind: "added"; readonly path: Path };

export type EditorState = { readonly history: History; readonly selection: EditorSelection };

export type EditorAction =
  | { readonly kind: "select"; readonly path: Path | null }
  | { readonly kind: "add-screen"; readonly key: ScreenKey }
  | { readonly kind: "add-part"; readonly screen: ScreenKey; readonly key: PartKind }
  | { readonly kind: "add-item"; readonly key: NewItemKey; readonly point: InsertionPoint }
  | { readonly kind: "remove"; readonly path: Path }
  | { readonly kind: "duplicate"; readonly path: Path }
  | {
      readonly kind: "move-part";
      readonly path: Path;
      readonly placement: Placement;
      readonly distance: Point;
      readonly gesture: number | null;
    }
  | { readonly kind: "move"; readonly path: Path; readonly to: number }
  | {
      readonly kind: "rename";
      readonly path: Path;
      readonly name: string;
      readonly timestamp: number;
    }
  | {
      readonly kind: "set-option";
      readonly path: Path;
      readonly key: string;
      readonly value: Json | undefined;
      readonly timestamp: number;
    }
  | {
      readonly kind: "set-options";
      readonly path: Path;
      readonly changes: OptionChanges;
      readonly timestamp: number;
    }
  | {
      readonly kind: "set-reference";
      readonly path: Path;
      readonly key: string;
      readonly target: Path | null;
      readonly changes: OptionChanges;
      readonly timestamp: number;
    }
  | { readonly kind: "replace"; readonly file: MenuFile }
  | { readonly kind: "undo" }
  | { readonly kind: "redo" };

function setReferenceWithChanges(
  file: MenuFile,
  action: Extract<EditorAction, { readonly kind: "set-reference" }>,
): MenuFile | null {
  const referenced = setReference(file, action.path, action.key, action.target);
  return referenced === null ? null : setOptions(referenced, action.path, action.changes);
}

const RENAME_MERGE_PREFIX = "rename";
const OPTION_MERGE_PREFIX = "option";
const OPTIONS_MERGE_PREFIX = "options";
const REFERENCE_MERGE_PREFIX = "reference";
const MERGE_SEPARATOR = ":";
const NO_SELECTION: EditorSelection = { kind: "none" };

export const createEditorState = (file: MenuFile): EditorState => ({
  history: createHistory(file),
  selection: NO_SELECTION,
});

export const readSelectedPath = (selection: EditorSelection): Path | null =>
  selection.kind === "none" ? null : selection.path;

const select = (path: Path | null): EditorSelection =>
  path === null ? NO_SELECTION : { kind: "selected", path };

function selectParent(path: Path): EditorSelection {
  const screen = findScreenKind(path[0]);
  return screen && path.length > 1 ? select([screen.key]) : NO_SELECTION;
}

function keepValidSelection(selection: EditorSelection, file: MenuFile): EditorSelection {
  const path = readSelectedPath(selection);
  if (path === null) return selection;
  const screen = findScreenKind(path[0]);
  if (screen && !hasCanvas(file, screen.key)) return NO_SELECTION;
  return readAt(file, path) === undefined ? selectParent(path) : selection;
}

function commit(
  state: EditorState,
  file: MenuFile | null,
  selection: EditorSelection,
  merge: Merge | null,
): EditorState {
  if (file === null) return state;
  const history = record(state.history, file, merge);
  return { history, selection: keepValidSelection(selection, history.present) };
}

function commitInsertion(
  state: EditorState,
  insertion: Insertion | null,
  createSelection: (path: Path) => EditorSelection,
): EditorState {
  if (insertion === null) return state;
  return commit(state, insertion.file, createSelection(insertion.path), null);
}

const travel = (state: EditorState, history: History): EditorState => ({
  history,
  selection: keepValidSelection(state.selection, history.present),
});

const markAdded = (path: Path): EditorSelection => ({ kind: "added", path });

export function reduceEditor(state: EditorState, action: EditorAction): EditorState {
  const file = state.history.present;
  switch (action.kind) {
    case "select":
      return { ...state, selection: select(action.path) };
    case "add-screen":
      return commitInsertion(state, insertScreen(file, action.key), markAdded);
    case "add-part":
      return commitInsertion(state, insertPart(file, action.screen, action.key), markAdded);
    case "add-item":
      return commitInsertion(state, insertItem(file, action.key, action.point), markAdded);
    case "remove":
      return commit(state, remove(file, action.path), selectParent(action.path), null);
    case "duplicate":
      return commitInsertion(state, duplicate(file, action.path), select);
    case "move-part": {
      const { path, placement, distance, gesture } = action;
      const moved = setOptions(file, path, movePart(placement, distance));
      const merge =
        gesture === null
          ? null
          : { key: `drag:${formatPath(path)}:${gesture}`, timestamp: gesture };
      return commit(state, moved, state.selection, merge);
    }
    case "move":
      return commitInsertion(state, move(file, action.path, action.to), select);
    case "rename":
      return commit(state, rename(file, action.path, action.name), state.selection, {
        key: `${RENAME_MERGE_PREFIX}:${formatPath(action.path)}`,
        timestamp: action.timestamp,
      });
    case "set-option":
      return commit(
        state,
        setOption(file, action.path, action.key, action.value),
        state.selection,
        {
          key: `${OPTION_MERGE_PREFIX}:${formatPath(action.path)}:${action.key}`,
          timestamp: action.timestamp,
        },
      );
    case "set-options":
      return commit(state, setOptions(file, action.path, action.changes), state.selection, {
        key: [
          OPTIONS_MERGE_PREFIX,
          formatPath(action.path),
          Object.keys(action.changes).toSorted().join(","),
        ].join(MERGE_SEPARATOR),
        timestamp: action.timestamp,
      });
    case "set-reference":
      return commit(state, setReferenceWithChanges(file, action), state.selection, {
        key: [REFERENCE_MERGE_PREFIX, formatPath(action.path), action.key].join(MERGE_SEPARATOR),
        timestamp: action.timestamp,
      });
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
