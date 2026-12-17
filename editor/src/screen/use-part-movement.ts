import { useEffect, useEffectEvent, useRef, type PointerEvent } from "react";
import { isTyping } from "../app/is-typing.ts";
import type { Placement } from "gpc-ui/generator/canvas/place.ts";
import { findNudge } from "../canvas/nudge.ts";
import { pickPart } from "../canvas/pick.ts";
import type { Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Point } from "./layout.ts";
import { readPoint } from "./read-point.ts";

type Drag = {
  readonly path: Path;
  readonly pointer: number;
  readonly origin: Point;
  readonly placement: Placement;
  readonly gesture: number;
};

const PRIMARY_BUTTON = 0;
const OTHER_CONTROLS = '[role="dialog"], [role="menu"], [role="listbox"], [role="group"], aside';

export function usePartMovement(editor: Editor | null) {
  const drag = useRef<Drag | null>(null);
  const canvas = editor?.canvas;
  const nudge = useEffectEvent((event: KeyboardEvent) => {
    const selected = canvas?.selected;
    if (!selected?.placement || drag.current || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
    if (event.target instanceof Element && event.target.closest(OTHER_CONTROLS)) return;
    const distance = findNudge(event);
    if (!distance) return;
    event.preventDefault();
    editor?.dispatch({
      kind: "move-part",
      path: selected.path,
      placement: selected.placement,
      distance,
      gesture: null,
    });
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => nudge(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const begin = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!canvas || !editor || event.button !== PRIMARY_BUTTON || !event.isPrimary) return;
    const origin = readPoint(event);
    const entry = pickPart(canvas.entries, origin);
    editor.dispatch({ kind: "select", path: entry?.path ?? [canvas.screen] });
    if (!entry?.placement) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      path: entry.path,
      placement: entry.placement,
      origin,
      pointer: event.pointerId,
      gesture: event.timeStamp,
    };
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointer || !editor) return;
    const { origin, path, placement, gesture } = current;
    const point = readPoint(event);
    const distance = { x: point.x - origin.x, y: point.y - origin.y };
    editor.dispatch({ kind: "move-part", path, placement, distance, gesture });
  };
  const finish = (event: PointerEvent<HTMLCanvasElement>) => {
    if (drag.current?.pointer === event.pointerId) drag.current = null;
  };
  return { begin, move, finish };
}
