import type { Build } from "../build/use-build.ts";
import { useCopied } from "../clipboard/use-copied.ts";
import { saveTextFile } from "./access.ts";
import { SCRIPT_FILE_TYPE } from "./type.ts";
import { SAVE_FAILED } from "./use-menu-file.ts";

export type ScriptFileCommands = {
  readonly isCopied: boolean;
  readonly copyScript: () => void;
  readonly downloadScript: () => void;
};

export function useScriptFile(
  build: Build,
  baseName: string,
  onError: (message: string | null) => void,
): ScriptFileCommands {
  const copier = useCopied(reportError);
  const script = build.kind === "built" ? build.output.script : null;
  return {
    isCopied: copier.isCopied,
    copyScript: () => {
      if (script !== null) copier.copy(script);
    },
    downloadScript: () => {
      if (script === null) return;
      saveTextFile({
        name: `${baseName}${SCRIPT_FILE_TYPE.extension}`,
        text: script,
        type: SCRIPT_FILE_TYPE,
        handle: null,
      }).catch((failure: unknown) => {
        reportError(failure);
        onError(SAVE_FAILED);
      });
    },
  };
}
