import { useState } from "react";
import { convertToIdentifier } from "../document/identifiers.ts";
import { EMPTY_FILE, formatMenuFile, parseMenuFile, type MenuFile } from "../document/menu-file.ts";
import type { Editor } from "../document/use-editor.ts";
import { openTextFile, saveTextFile } from "./access.ts";
import { MENU_FILE_TYPE } from "./type.ts";

const FALLBACK_FILE_NAME = "menu";
export const SAVE_FAILED = "The file couldn't be saved. Try again, or save it under a new name.";
const OPEN_FAILED = "The file couldn't be opened. Try again, or pick another file.";

export type MenuFileCommands = {
  readonly baseName: string;
  readonly createNew: () => void;
  readonly open: () => void;
  readonly save: () => void;
};

const describeWrongFile = (name: string): string =>
  `${name} isn't a menu file. Open a .json file saved from the editor.`;

function readBaseName(file: MenuFile): string {
  const name = file["name"];
  return (typeof name === "string" ? convertToIdentifier(name) : null) ?? FALLBACK_FILE_NAME;
}

export function useMenuFile(
  editor: Editor,
  onError: (message: string | null) => void,
): MenuFileCommands {
  const [handle, setHandle] = useState<FileSystemFileHandle | null>(null);
  const baseName = readBaseName(editor.file);

  const open = async () => {
    const opened = await openTextFile(MENU_FILE_TYPE);
    if (opened === null) return;
    const file = parseMenuFile(opened.text);
    if (file === null) {
      onError(describeWrongFile(opened.name));
      return;
    }
    editor.dispatch({ kind: "replace", file });
    setHandle(opened.handle);
    onError(null);
  };

  const save = async () => {
    const saved = await saveTextFile({
      name: `${baseName}${MENU_FILE_TYPE.extension}`,
      text: formatMenuFile(editor.file),
      type: MENU_FILE_TYPE,
      handle,
    });
    if (saved !== null) setHandle(saved);
    onError(null);
  };

  return {
    baseName,
    createNew: () => {
      editor.dispatch({ kind: "replace", file: EMPTY_FILE });
      setHandle(null);
      onError(null);
    },
    open: () => {
      open().catch((failure: unknown) => {
        reportError(failure);
        onError(OPEN_FAILED);
      });
    },
    save: () => {
      save().catch((failure: unknown) => {
        reportError(failure);
        onError(SAVE_FAILED);
      });
    },
  };
}
