import { Button as BaseButton } from "@base-ui/react/button";
import { useState } from "react";
import { describe, readName } from "../catalog/describe.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { ContextMenu } from "../design-system/context-menu/context-menu.tsx";
import { readSelectedPath } from "../document/editor.ts";
import { isSamePath, lastIndexOf, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import { createDragHandlers, type Drag } from "./drag.ts";
import { listLayerActions } from "./layer-actions.ts";
import { createLayerKeyHandler } from "./layer-keys.ts";
import { NoteText, type Note } from "./note.tsx";
import { RenameField } from "./rename-field.tsx";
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
  const [isRenaming, setIsRenaming] = useState(false);
  const kind = describe(editor.file, path);
  const name = readName(editor.file, path);
  const selected = readSelectedPath(editor.selection);
  const isSelected = isSamePath(selected, path);
  const isAdded = isSelected && editor.selection.kind === "added";
  const index = lastIndexOf(path);
  const canRename = kind?.nameKey !== null && kind?.nameKey !== undefined;
  const startRenaming = () => setIsRenaming(true);
  const move = (to: number) => editor.dispatch({ kind: "move", path, to });
  const remove = onRemove === null ? null : () => onRemove(path);
  const actions = listLayerActions(editor.file, path, {
    rename: canRename ? startRenaming : null,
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
  const handleKey = createLayerKeyHandler({
    isSelected,
    canRename,
    index,
    onRename: startRenaming,
    onRemove: remove,
    onMove: move,
  });

  const renameField = isRenaming ? (
    <RenameField
      name={name}
      title={title}
      placeholder={kind?.label ?? title}
      onRename={(next) =>
        editor.dispatch({ kind: "rename", path, name: next, timestamp: Date.now() })
      }
      onClose={() => setIsRenaming(false)}
    />
  ) : null;
  const isNameInNote = layout === "cell";
  const content = (
    <>
      <span
        className={
          emphasis === "emphasized" ? "layer__title layer__title--emphasized" : "layer__title"
        }
      >
        {isNameInNote ? title : (renameField ?? title)}
      </span>
      {isNameInNote ? (
        <NoteText note={note}>{renameField}</NoteText>
      ) : (
        renameField === null && <NoteText note={note}>{null}</NoteText>
      )}
    </>
  );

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
        {isRenaming ? (
          <div className="layer__button">{content}</div>
        ) : (
          <BaseButton
            className="layer__button"
            aria-current={isSelected ? "true" : undefined}
            onClick={() => editor.dispatch({ kind: "select", path })}
            onDoubleClick={canRename ? startRenaming : undefined}
            onKeyDown={handleKey}
          >
            {content}
          </BaseButton>
        )}
      </div>
    </ContextMenu>
  );
}
