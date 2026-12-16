import { useState } from "react";
import type { Build } from "../build/use-build.ts";
import { useCopied } from "../clipboard/use-copied.ts";
import { convertToIdentifier } from "../document/identifiers.ts";
import { EMPTY_FILE, formatMenuFile, parseMenuFile, type MenuFile } from "../document/menu-file.ts";
import type { Editor } from "../document/use-editor.ts";
import { openTextFile, saveTextFile } from "./file-access.ts";
import { MENU_FILE_TYPE, SCRIPT_FILE_TYPE } from "./file-type.ts";

const FALLBACK_FILE_NAME = "menu";
const SAVE_FAILED = "The file couldn't be saved. Try again, or save it under a new name.";
const OPEN_FAILED = "The file couldn't be opened. Try again, or pick another file.";

export type Files = {
  readonly error: string | null;
  readonly isCopied: boolean;
  readonly createNew: () => void;
  readonly open: () => void;
  readonly save: () => void;
  readonly copyScript: () => void;
  readonly downloadScript: () => void;
};

const describeWrongFile = (name: string): string =>
  `${name} isn't a menu file. Open a .json file saved from the editor.`;

function readBaseName(file: MenuFile): string {
  const name = file["name"];
  return (typeof name === "string" ? convertToIdentifier(name) : null) ?? FALLBACK_FILE_NAME;
}

export function useFiles(editor: Editor, build: Build): Files {
  const [handle, setHandle] = useState<FileSystemFileHandle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const copier = useCopied(reportError);
  const baseName = readBaseName(editor.file);
  const isBuilt = build.kind === "built";

  const open = async () => {
    const opened = await openTextFile(MENU_FILE_TYPE);
    if (opened === null) return;
    const file = parseMenuFile(opened.text);
    if (file === null) {
      setError(describeWrongFile(opened.name));
      return;
    }
    editor.dispatch({ kind: "replace", file });
    setHandle(opened.handle);
    setError(null);
  };

  const save = async () => {
    const saved = await saveTextFile({
      name: `${baseName}${MENU_FILE_TYPE.extension}`,
      text: formatMenuFile(editor.file),
      type: MENU_FILE_TYPE,
      handle,
    });
    if (saved !== null) setHandle(saved);
    setError(null);
  };

  return {
    error,
    isCopied: copier.isCopied,
    createNew: () => {
      editor.dispatch({ kind: "replace", file: EMPTY_FILE });
      setHandle(null);
      setError(null);
    },
    open: () => {
      open().catch((failure: unknown) => {
        reportError(failure);
        setError(OPEN_FAILED);
      });
    },
    save: () => {
      save().catch((failure: unknown) => {
        reportError(failure);
        setError(SAVE_FAILED);
      });
    },
    copyScript: () => {
      if (isBuilt) copier.copy(build.script);
    },
    downloadScript: () => {
      if (!isBuilt) return;
      saveTextFile({
        name: `${baseName}${SCRIPT_FILE_TYPE.extension}`,
        text: build.script,
        type: SCRIPT_FILE_TYPE,
        handle: null,
      }).catch((failure: unknown) => {
        reportError(failure);
        setError(SAVE_FAILED);
      });
    },
  };
}
