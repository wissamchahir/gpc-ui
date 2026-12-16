import { describe, readName } from "../catalog/describe.ts";
import { selectedPath } from "../document/editor.ts";
import { startsWith, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import { findChildren } from "./children.ts";
import type { Drag } from "./drag.ts";
import { Layer, type Note } from "./layer.tsx";
import "./tree.css";

type TreeProperties = {
  editor: Editor;
  path: Path;
  drag: Drag;
  depth: number;
  onRemove: (path: Path) => void;
};

function findIndexWithin(selected: Path | null, container: Path): number | null {
  if (selected === null || selected.length <= container.length || !startsWith(selected, container))
    return null;
  const index = selected[container.length];
  return typeof index === "number" ? index : null;
}

function TreeRow({ editor, path, drag, onRemove }: Omit<TreeProperties, "depth">) {
  const children = findChildren(editor.file, path);
  const label = describe(editor.file, path)?.label ?? "";
  const name = readName(editor.file, path);
  const title = name === "" ? label : name;
  const note: Note =
    children !== null
      ? { kind: "count", count: children.count }
      : label !== title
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
      isEmphasized={children !== null}
      onRemove={onRemove}
    />
  );
}

const guideClass = (element: string, isLit: boolean): string =>
  `tree__guide tree__guide--${element}${isLit ? " tree__guide--lit" : ""}`;

export function Tree({ editor, path, drag, depth, onRemove }: TreeProperties) {
  const children = findChildren(editor.file, path);
  if (children === null || children.count === 0) return null;
  const selectedIndex = findIndexWithin(selectedPath(editor.selection), children.container) ?? -1;
  return (
    <ul className={depth === 0 ? "tree" : "tree tree--nested"}>
      {Array.from({ length: children.count }, (_, index) => {
        const child = [...children.container, index];
        const isLast = index === children.count - 1;
        return (
          <li key={index} className="tree__item">
            <span className={guideClass("upper", selectedIndex >= index)} aria-hidden="true" />
            {!isLast && (
              <span className={guideClass("lower", selectedIndex > index)} aria-hidden="true" />
            )}
            <span className={guideClass("tick", selectedIndex === index)} aria-hidden="true" />
            <TreeRow editor={editor} path={child} drag={drag} onRemove={onRemove} />
            <Tree editor={editor} path={child} drag={drag} depth={depth + 1} onRemove={onRemove} />
          </li>
        );
      })}
    </ul>
  );
}
