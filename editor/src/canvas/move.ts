import type { Placement } from "gpc-ui/generator/canvas/place.ts";
import type { Point } from "../screen/layout.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../screen/size.ts";

function limit(distance: number, start: number, length: number, total: number) {
  return Math.max(-start, Math.min(Math.round(distance), total - start - length));
}

export function movePart({ part, bounds }: Placement, distance: Point) {
  const horizontal = limit(distance.x, bounds.x, bounds.width, SCREEN_WIDTH);
  const vertical = limit(distance.y, bounds.y, bounds.height, SCREEN_HEIGHT);
  const x = part.x + horizontal;
  const y = part.y + vertical;
  return part.kind === "line"
    ? { x, y, toX: part.toX + horizontal, toY: part.toY + vertical }
    : { x, y };
}
