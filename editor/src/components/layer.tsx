import { Button as BaseButton } from "@base-ui/react/button";
import { joinClassNames } from "../design-system/class-names.ts";
import { ContextMenu } from "../design-system/context-menu/context-menu.tsx";
import { readSelectedPath } from "../document/editor.ts";
import { isSamePath, lastIndexOf, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import { createDragHandlers, type Drag } from "./drag.ts";
import { listLayerActions } from "./layer-actions.ts";
import { createLayerKeyHandler } from "./layer-keys.ts";
import { NoteText, type Note } from "./note.tsx";
import "./layer.css";

type LayerLayout = "row" | "tree-row" | "cell";
type Emphasis = "plain" | "emphasized";

type LayerProperties = {
  editor: Editor;
  path: Path;
  drag: Drag;
  layout: LayerLayout;
  title: string;
  note: Note;
  emphasis: Emphasis;
  onRemove: ((path: Path) => void) | null;
  className?: string;
};

export function Layer(properties: LayerProperties) {
  const { editor, path, drag, layout, title, note, emphasis, onRemove, className } = properties;
  const selected = readSelectedPath(editor.selection);
  const isSelected =
    isSamePath(selected, path) || (layout === "cell" && editor.canvas?.screen === path[0]);
  const isAdded = isSamePath(selected, path) && editor.selection.kind === "added";
  const index = lastIndexOf(path);
  const move = (to: number) => editor.dispatch({ kind: "move", path, to });
  const remove = onRemove === null ? null : () => onRemove(path);
  const actions = listLayerActions(editor.file, path, {
    duplicate: () => editor.dispatch({ kind: "duplicate", path }),
    move,
    remove,
  });
  const dragHandlers =
    index === null
      ? {}
      : createDragHandlers(drag, path, (from, to) =>
          editor.dispatch({ kind: "move", path: from, to }),
        );
  const handleKey = createLayerKeyHandler({ index, onRemove: remove, onMove: move });

  const titleClassName =
    emphasis === "emphasized" ? "layer__title layer__title--emphasized" : "layer__title";

  return (
    <ContextMenu actions={actions}>
      <div
        className={joinClassNames(
          "layer",
          `layer--${layout}`,
          isSelected ? "layer--selected" : undefined,
          isAdded ? "layer--added" : undefined,
          isSamePath(drag.target, path) ? "layer--drop-target" : undefined,
          className,
        )}
        {...dragHandlers}
      >
        <BaseButton
          className="layer__button"
          aria-current={isSelected ? "true" : undefined}
          onClick={() => editor.dispatch({ kind: "select", path })}
          onKeyDown={handleKey}
        >
          <span className={titleClassName}>{title}</span>
          <NoteText note={note} />
        </BaseButton>
      </div>
    </ContextMenu>
  );
}
