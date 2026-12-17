import { Button as BaseButton } from "@base-ui/react/button";
import { readName } from "../catalog/describe.ts";
import { readSelectedPath } from "../document/editor.ts";
import type { Editor } from "../document/use-editor.ts";
import "./script-name.css";

const UNTITLED = "Untitled script";

export function ScriptName({ editor }: { editor: Editor }) {
  const isSelected = readSelectedPath(editor.selection)?.length === 0;
  return (
    <BaseButton
      className={isSelected ? "script-name script-name--selected" : "script-name"}
      onClick={() => editor.dispatch({ kind: "select", path: [] })}
    >
      {readName(editor.file, []) ?? UNTITLED}
    </BaseButton>
  );
}
