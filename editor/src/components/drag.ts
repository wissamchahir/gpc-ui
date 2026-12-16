import { useState, type DragEvent } from "react";
import { formatPath, lastIndexOf, samePath, type Path } from "../document/path.ts";

const MOVE_EFFECT = "move";

export type Drag = {
  readonly dragged: Path | null;
  readonly target: Path | null;
  readonly start: (path: Path) => void;
  readonly enter: (path: Path | null) => void;
  readonly finish: () => void;
};

export function useDrag(): Drag {
  const [dragged, setDragged] = useState<Path | null>(null);
  const [target, setTarget] = useState<Path | null>(null);
  return {
    dragged,
    target,
    start: setDragged,
    enter: setTarget,
    finish: () => {
      setDragged(null);
      setTarget(null);
    },
  };
}

const shareList = (first: Path, second: Path): boolean =>
  formatPath(first.slice(0, -1)) === formatPath(second.slice(0, -1));

export type DragHandlers = {
  readonly draggable: true;
  readonly onDragStart: (event: DragEvent) => void;
  readonly onDragOver: (event: DragEvent) => void;
  readonly onDragLeave: () => void;
  readonly onDrop: (event: DragEvent) => void;
  readonly onDragEnd: () => void;
};

export function createDragHandlers(
  drag: Drag,
  path: Path,
  move: (from: Path, to: number) => void,
): DragHandlers {
  const canDrop = drag.dragged !== null && shareList(drag.dragged, path);
  return {
    draggable: true,
    onDragStart: (event) => {
      event.stopPropagation();
      event.dataTransfer.effectAllowed = MOVE_EFFECT;
      drag.start(path);
    },
    onDragOver: (event) => {
      if (!canDrop) return;
      event.preventDefault();
      event.stopPropagation();
      if (!samePath(drag.target, path)) drag.enter(path);
    },
    onDragLeave: () => drag.enter(null),
    onDrop: (event) => {
      event.preventDefault();
      event.stopPropagation();
      const index = lastIndexOf(path);
      if (canDrop && drag.dragged !== null && index !== null) move(drag.dragged, index);
      drag.finish();
    },
    onDragEnd: drag.finish,
  };
}
