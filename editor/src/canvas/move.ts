import { placePart } from "gpc-ui/generator/canvas/place.ts";
import type { Point } from "../screen/layout.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../screen/size.ts";

export type Placement = ReturnType<typeof placePart>;

function limit(distance: number, start: number, length: number, total: number) {
  return Math.max(-start, Math.min(distance, total - start - length));
}

export function movePart({ part, bounds }: Placement, distance: Point) {
  const horizontal = limit(distance.x, bounds.x, bounds.width, SCREEN_WIDTH);
  const vertical = limit(distance.y, bounds.y, bounds.height, SCREEN_HEIGHT);
  const x = part.x + horizontal;
  const y = part.y + vertical;
  const moved =
    part.kind === "line"
      ? { ...part, x, y, toX: part.toX + horizontal, toY: part.toY + vertical }
      : { ...part, x, y };
  const placed = placePart(moved).part;
  return placed.kind === "line"
    ? { x: placed.x, y: placed.y, toX: placed.toX, toY: placed.toY }
    : { x: placed.x, y: placed.y };
}
