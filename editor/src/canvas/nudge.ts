import type { Point } from "../screen/layout.ts";

const LARGE_STEP = 8;
const DIRECTIONS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export function findNudge(event: Pick<KeyboardEvent, "key" | "shiftKey">): Point | null {
  const direction = DIRECTIONS[event.key];
  if (!direction) return null;
  if (!event.shiftKey) return direction;
  return { x: direction.x * LARGE_STEP, y: direction.y * LARGE_STEP };
}
