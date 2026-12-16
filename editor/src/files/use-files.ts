import { useState } from "react";
import type { Build } from "../build/use-build.ts";
import type { Editor } from "../document/use-editor.ts";
import { useMenuFile } from "./use-menu-file.ts";
import { useScriptFile } from "./use-script-file.ts";

export type Files = {
  readonly error: string | null;
  readonly isCopied: boolean;
  readonly createNew: () => void;
  readonly open: () => void;
  readonly save: () => void;
  readonly copyScript: () => void;
  readonly downloadScript: () => void;
};

export function useFiles(editor: Editor, build: Build): Files {
  const [error, setError] = useState<string | null>(null);
  const menuFile = useMenuFile(editor, setError);
  const scriptFile = useScriptFile(build, menuFile.baseName, setError);
  return {
    error,
    isCopied: scriptFile.isCopied,
    createNew: menuFile.createNew,
    open: menuFile.open,
    save: menuFile.save,
    copyScript: scriptFile.copyScript,
    downloadScript: scriptFile.downloadScript,
  };
}
