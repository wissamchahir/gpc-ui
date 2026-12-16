import { readName } from "../catalog/describe.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { Button } from "../design-system/button/button.tsx";
import { VisuallyHidden } from "../design-system/visually-hidden/visually-hidden.tsx";
import { Tooltip } from "../design-system/tooltip/tooltip.tsx";
import { formatShortcutHint } from "../app/shortcuts.ts";
import { readSelectedPath } from "../document/editor.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Files } from "../files/use-files.ts";
import "./top-bar.css";

const UNTITLED = "Untitled script";

type TopBarProperties = { editor: Editor; files: Files; isBuilt: boolean; className: string };

function Divider() {
  return <span className="top-bar__divider" aria-hidden="true" />;
}

export function TopBar({ editor, files, isBuilt, className }: TopBarProperties) {
  const name = readName(editor.file, []);
  const isSelected = readSelectedPath(editor.selection)?.length === 0;
  return (
    <header className={joinClassNames("top-bar", className)}>
      <button
        type="button"
        className={isSelected ? "top-bar__name top-bar__name--selected" : "top-bar__name"}
        onClick={() => editor.dispatch({ kind: "select", path: [] })}
      >
        {name ?? UNTITLED}
      </button>
      <div className="top-bar__actions">
        <Tooltip label={formatShortcutHint("undo")}>
          <Button
            tone="muted"
            disabled={!editor.canUndo}
            onClick={() => editor.dispatch({ kind: "undo" })}
          >
            Undo
          </Button>
        </Tooltip>
        <Tooltip label={formatShortcutHint("redo")}>
          <Button
            tone="muted"
            disabled={!editor.canRedo}
            onClick={() => editor.dispatch({ kind: "redo" })}
          >
            Redo
          </Button>
        </Tooltip>
        <Divider />
        <Button tone="muted" onClick={files.createNew}>
          New
        </Button>
        <Tooltip label={formatShortcutHint("open")}>
          <Button tone="muted" onClick={files.open}>
            Open
          </Button>
        </Tooltip>
        <Tooltip label={formatShortcutHint("save")}>
          <Button tone="muted" onClick={files.save}>
            Save
          </Button>
        </Tooltip>
        <Divider />
        <Button tone="muted" disabled={!isBuilt} onClick={files.downloadScript}>
          Download
        </Button>
        <Button
          tone="primary"
          className="top-bar__copy"
          disabled={!isBuilt}
          onClick={files.copyScript}
        >
          {files.isCopied ? "Copied" : "Copy script"}
        </Button>
      </div>
      <VisuallyHidden element="span" role="status">
        {files.isCopied ? "Copied the script" : ""}
      </VisuallyHidden>
    </header>
  );
}
