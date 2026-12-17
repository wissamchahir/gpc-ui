import { useReducer, type Dispatch } from "react";
import { findCanvas, type Canvas } from "../canvas/selection.ts";
import {
  createEditorState,
  readSelectedPath,
  reduceEditor,
  type EditorAction,
  type EditorSelection,
} from "./editor.ts";
import type { MenuFile } from "./menu-file.ts";

export type Editor = {
  readonly file: MenuFile;
  readonly canvas: Canvas | null;
  readonly selection: EditorSelection;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly dispatch: Dispatch<EditorAction>;
};

export function useEditor(initialFile: MenuFile): Editor {
  const [state, dispatch] = useReducer(reduceEditor, initialFile, createEditorState);
  return {
    file: state.history.present,
    canvas: findCanvas(state.history.present, readSelectedPath(state.selection)),
    selection: state.selection,
    canUndo: state.history.past.length > 0,
    canRedo: state.history.future.length > 0,
    dispatch,
  };
}
