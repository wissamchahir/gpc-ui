import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./size.ts";

const LIT_COLOR = "--screen-lit";
const DARK_COLOR = "--screen-dark";

export function paintScreen(canvas: HTMLCanvasElement, pixels: Uint8Array): void {
  const ratio = devicePixelRatio;
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null) return;
  const style = getComputedStyle(canvas);
  const cell = width / SCREEN_WIDTH;
  context.fillStyle = style.getPropertyValue(DARK_COLOR);
  context.fillRect(0, 0, width, height);
  context.fillStyle = style.getPropertyValue(LIT_COLOR);
  for (let row = 0; row < SCREEN_HEIGHT; row += 1) {
    const top = Math.round(row * cell);
    const bottom = Math.round((row + 1) * cell);
    for (let column = 0; column < SCREEN_WIDTH; column += 1) {
      if (pixels[row * SCREEN_WIDTH + column] === 0) continue;
      const left = Math.round(column * cell);
      context.fillRect(left, top, Math.round((column + 1) * cell) - left, bottom - top);
    }
  }
}
