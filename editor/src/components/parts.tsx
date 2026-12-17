import type { Canvas } from "../canvas/selection.ts";
import { LABELS } from "../canvas/templates.ts";
import { readTitle } from "../canvas/title.ts";
import { formatPath, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Drag } from "./drag.ts";
import { Layer } from "./layer.tsx";

type PartsProperties = {
  editor: Editor;
  canvas: Canvas;
  drag: Drag;
  onRemove: (path: Path) => void;
};

export function Parts({ editor, canvas, drag, onRemove }: PartsProperties) {
  if (!canvas.entries.length) return null;
  return (
    <ul className="components__parts" aria-label="Parts">
      {canvas.entries.map((entry) => {
        const title = readTitle(entry);
        const label = entry.given && LABELS[entry.given.kind];
        const bounds = entry.placement?.bounds;
        const detail = label !== title ? label : bounds && `${bounds.width} × ${bounds.height}`;
        return (
          <li key={formatPath(entry.path)}>
            <Layer
              editor={editor}
              path={entry.path}
              drag={drag}
              layout="row"
              title={title}
              note={detail ? { kind: "text", text: detail } : { kind: "none" }}
              emphasis="plain"
              onRemove={onRemove}
            />
          </li>
        );
      })}
    </ul>
  );
}
