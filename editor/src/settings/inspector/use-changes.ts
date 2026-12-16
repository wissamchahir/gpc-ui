import type { Kind } from "../../catalog/kinds.ts";
import { collectIdentifiers } from "../../document/identifiers.ts";
import type { JsonObject } from "../../document/json.ts";
import type { Path } from "../../document/path.ts";
import type { OptionChanges } from "../../document/set-options.ts";
import type { Editor } from "../../document/use-editor.ts";
import { translateChanges } from "../translation/translate-changes.ts";
import type { Values } from "../translation/values.ts";

type Changes = {
  readonly change: (changes: Values) => void;
  readonly clear: (keys: readonly string[]) => void;
  readonly reference: (key: string, target: Path | null) => void;
};

export function useChanges(editor: Editor, path: Path, kind: Kind, node: JsonObject): Changes {
  const write = (changes: OptionChanges) =>
    editor.dispatch({ kind: "set-options", path, changes, timestamp: Date.now() });
  return {
    change: (changes) =>
      write(translateChanges(kind.key, node, changes, collectIdentifiers(editor.file))),
    clear: (keys) => write(Object.fromEntries(keys.map((key) => [key, undefined]))),
    reference: (key, target) => {
      const translated = translateChanges(
        kind.key,
        node,
        { [key]: target === null ? undefined : key },
        collectIdentifiers(editor.file),
      );
      const changes = Object.fromEntries(
        Object.entries(translated).filter(([name]) => name !== key),
      );
      editor.dispatch({
        kind: "set-reference",
        path,
        key,
        target,
        changes,
        timestamp: Date.now(),
      });
    },
  };
}
