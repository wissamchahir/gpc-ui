import { describe, readName } from "../catalog/describe.ts";
import { readSelectedPath } from "../document/editor.ts";
import { readIdentifier } from "../document/identifiers.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { hasPrefix, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import { createSequence } from "../sequence.ts";
import { findChildren } from "./children.ts";
import type { Drag } from "./drag.ts";
import { Layer } from "./layer.tsx";
import type { Note } from "./note.tsx";
import "./tree.css";

type Nesting = "root" | "nested";

type TreeProperties = {
  editor: Editor;
  path: Path;
  drag: Drag;
  nesting: Nesting;
  onRemove: (path: Path) => void;
};

const UNKNOWN_TITLE = "Unknown";

function findIndexWithin(selected: Path | null, container: Path): number | null {
  if (selected === null || selected.length <= container.length || !hasPrefix(selected, container))
    return null;
  const index = selected[container.length];
  return typeof index === "number" ? index : null;
}

function createItemKey(file: MenuFile, path: Path, index: number): string {
  const identifier = readIdentifier(file, path);
  return identifier === null ? `position-${index}` : `identifier-${identifier}`;
}

function TreeRow({ editor, path, drag, onRemove }: Omit<TreeProperties, "nesting">) {
  const children = findChildren(editor.file, path);
  const label = describe(editor.file, path)?.label ?? null;
  const title = readName(editor.file, path) ?? label ?? UNKNOWN_TITLE;
  const note: Note =
    children !== null
      ? { kind: "count", count: children.count }
      : label !== null && label !== title
        ? { kind: "text", text: label }
        : { kind: "none" };
  return (
    <Layer
      editor={editor}
      path={path}
      drag={drag}
      layout="tree-row"
      className="tree__row"
      title={title}
      note={note}
      emphasis={children !== null ? "emphasized" : "plain"}
      onRemove={onRemove}
    />
  );
}

const guideClass = (element: string, isLit: boolean): string =>
  `tree__guide tree__guide--${element}${isLit ? " tree__guide--lit" : ""}`;

const isReached = (selectedIndex: number | null, index: number): boolean =>
  selectedIndex !== null && selectedIndex >= index;

const isPassed = (selectedIndex: number | null, index: number): boolean =>
  selectedIndex !== null && selectedIndex > index;

export function Tree({ editor, path, drag, nesting, onRemove }: TreeProperties) {
  const children = findChildren(editor.file, path);
  if (children === null || children.count === 0) return null;
  const selectedIndex = findIndexWithin(readSelectedPath(editor.selection), children.container);
  return (
    <ul className={nesting === "root" ? undefined : "tree__nested"}>
      {createSequence(children.count).map((index) => {
        const child = [...children.container, index];
        const isLast = index === children.count - 1;
        return (
          <li key={createItemKey(editor.file, child, index)} className="tree__item">
            <span
              className={guideClass("upper", isReached(selectedIndex, index))}
              aria-hidden="true"
            />
            {!isLast && (
              <span
                className={guideClass("lower", isPassed(selectedIndex, index))}
                aria-hidden="true"
              />
            )}
            <span className={guideClass("tick", selectedIndex === index)} aria-hidden="true" />
            <TreeRow editor={editor} path={child} drag={drag} onRemove={onRemove} />
            <Tree editor={editor} path={child} drag={drag} nesting="nested" onRemove={onRemove} />
          </li>
        );
      })}
    </ul>
  );
}
