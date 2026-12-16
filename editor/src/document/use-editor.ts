import { useReducer, type Dispatch } from "react";
import {
  createEditorState,
  reduceEditor,
  type EditorAction,
  type EditorSelection,
} from "./editor.ts";
import type { MenuFile } from "./menu-file.ts";

export type Editor = {
  readonly file: MenuFile;
  readonly selection: EditorSelection;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly dispatch: Dispatch<EditorAction>;
};

export function useEditor(initialFile: MenuFile): Editor {
  const [state, dispatch] = useReducer(reduceEditor, initialFile, createEditorState);
  return {
    file: state.history.present,
    selection: state.selection,
    canUndo: state.history.past.length > 0,
    canRedo: state.history.future.length > 0,
    dispatch,
  };
}
