import { useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { describe, readName } from "../catalog/describe.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { ContextMenu } from "../design-system/context-menu/context-menu.tsx";
import { Input } from "../design-system/input/input.tsx";
import { selectedPath } from "../document/editor.ts";
import { lastIndexOf, samePath, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import { createDragHandlers, type Drag } from "./drag.ts";
import { listLayerActions } from "./layer-actions.ts";
import "./layer.css";

type Layout = "row" | "tree-row" | "cell";

export type Note =
  | { readonly kind: "none" }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "count"; readonly count: number };

type LayerProperties = {
  editor: Editor;
  path: Path;
  drag: Drag;
  layout: Layout;
  title: string;
  note: Note;
  isEmphasized: boolean;
  onRemove: ((path: Path) => void) | null;
  className?: string;
};

const EMPTY_COUNT = "Empty";
const RENAME_KEYS: ReadonlySet<string> = new Set(["F2", "Enter"]);
const REMOVE_KEYS: ReadonlySet<string> = new Set(["Delete", "Backspace"]);
const MOVE_STEPS: Readonly<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

const formatNote = (note: Note): string => {
  switch (note.kind) {
    case "none":
      return "";
    case "text":
      return note.text;
    case "count":
      return note.count === 0 ? EMPTY_COUNT : String(note.count);
    default: {
      const unhandled: never = note;
      return unhandled;
    }
  }
};

function NoteText({ note, children }: { note: Note; children: ReactNode }) {
  if (note.kind === "none" && children === null) return null;
  return (
    <span className={`layer__note layer__note--${note.kind}`}>{children ?? formatNote(note)}</span>
  );
}

export function Layer(properties: LayerProperties) {
  const { editor, path, drag, layout, title, note, isEmphasized, onRemove, className } = properties;
  const [isRenaming, setIsRenaming] = useState(false);
  const kind = describe(editor.file, path);
  const name = readName(editor.file, path);
  const selected = selectedPath(editor.selection);
  const isSelected = samePath(selected, path);
  const isAdded = isSelected && editor.selection.kind === "added";
  const index = lastIndexOf(path);
  const canRename = kind?.nameKey !== null && kind?.nameKey !== undefined;
  const move = (to: number) => editor.dispatch({ kind: "move", path, to });
  const actions = listLayerActions(editor.file, path, {
    rename: canRename ? () => setIsRenaming(true) : null,
    duplicate: () => editor.dispatch({ kind: "duplicate", path }),
    move,
    remove: onRemove === null ? null : () => onRemove(path),
  });
  const dragHandlers =
    index === null
      ? {}
      : createDragHandlers(drag, path, (from, to) =>
          editor.dispatch({ kind: "move", path: from, to }),
        );

  const finishRename = (event: FocusEvent<HTMLInputElement>) => {
    const next = event.currentTarget.value;
    if (next !== name) editor.dispatch({ kind: "rename", path, name: next, at: Date.now() });
    setIsRenaming(false);
  };

  const handleRenameKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key !== "Escape") return;
    event.currentTarget.value = name;
    setIsRenaming(false);
  };

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const isRenameKey = RENAME_KEYS.has(event.key) && (event.key === "F2" || isSelected);
    if (isRenameKey && canRename) {
      event.preventDefault();
      setIsRenaming(true);
      return;
    }
    if (REMOVE_KEYS.has(event.key) && onRemove !== null) {
      event.preventDefault();
      onRemove(path);
      return;
    }
    const step = MOVE_STEPS[event.key];
    if (!event.altKey || step === undefined || index === null) return;
    event.preventDefault();
    move(index + step);
  };

  const renameField = isRenaming ? (
    <Input
      appearance="bare"
      className="layer__rename"
      defaultValue={name}
      placeholder={kind?.label ?? title}
      aria-label={`Rename ${title}`}
      autoFocus
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={handleRenameKey}
      onBlur={finishRename}
    />
  ) : null;
  const isNameInNote = layout === "cell";
  const content = (
    <>
      <span className={isEmphasized ? "layer__title layer__title--emphasized" : "layer__title"}>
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
          samePath(drag.target, path) ? "layer--drop-target" : undefined,
          className,
        )}
        {...dragHandlers}
      >
        {isRenaming ? (
          <div className="layer__button">{content}</div>
        ) : (
          <button
            type="button"
            className="layer__button"
            aria-current={isSelected ? "true" : undefined}
            onClick={() => editor.dispatch({ kind: "select", path })}
            onDoubleClick={canRename ? () => setIsRenaming(true) : undefined}
            onKeyDown={handleKey}
          >
            {content}
          </button>
        )}
      </div>
    </ContextMenu>
  );
}
