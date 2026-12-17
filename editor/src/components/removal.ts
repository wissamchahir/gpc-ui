import { readTitle } from "../canvas/title.ts";
import { useEffect, useState } from "react";
import { readDisplayName } from "../catalog/describe.ts";
import { isSamePath, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";

const NOTICE_MILLISECONDS = 6000;
const FALLBACK_NAME = "Component";

type Removal = { readonly name: string; readonly timestamp: number };

export type Removals = {
  readonly removal: Removal | null;
  readonly remove: (path: Path) => void;
  readonly restore: () => void;
};

export function useRemovals(editor: Editor): Removals {
  const [removal, setRemoval] = useState<Removal | null>(null);
  useEffect(() => {
    if (removal === null) return;
    const timer = setTimeout(() => setRemoval(null), NOTICE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [removal]);
  return {
    removal,
    remove: (path) => {
      const entry = editor.canvas?.entries.find((part) => isSamePath(part.path, path));
      const name = entry ? readTitle(entry) : (readDisplayName(editor.file, path) ?? FALLBACK_NAME);
      editor.dispatch({ kind: "remove", path });
      setRemoval({ name, timestamp: Date.now() });
    },
    restore: () => {
      editor.dispatch({ kind: "undo" });
      setRemoval(null);
    },
  };
}
