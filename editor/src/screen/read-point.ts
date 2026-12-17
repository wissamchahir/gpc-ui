import type { MouseEvent } from "react";
import type { Point } from "./layout.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./size.ts";

export function readPoint(event: MouseEvent<HTMLCanvasElement>): Point {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.floor(((event.clientX - box.left) / box.width) * SCREEN_WIDTH),
    y: Math.floor(((event.clientY - box.top) / box.height) * SCREEN_HEIGHT),
  };
}
