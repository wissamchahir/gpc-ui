import type { Point } from "../screen/layout.ts";
import type { Entry } from "./selection.ts";

export function pickPart(entries: readonly Entry[], point: Point) {
  return (
    entries.findLast(({ placement }) => {
      if (!placement) return false;
      const { x, y, width, height } = placement.bounds;
      return point.x >= x && point.x < x + width && point.y >= y && point.y < y + height;
    }) ?? null
  );
}
