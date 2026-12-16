export const LIT = "#";
export const DARK = ".";

export type Pixel = typeof LIT | typeof DARK;
export type Pixels = readonly string[];
export type Cell = { readonly x: number; readonly y: number };
type Size = { readonly width: number; readonly height: number };
type Box = Size & { readonly left: number; readonly top: number };

export const createDarkPixels = ({ width, height }: Size): Pixels =>
  Array.from({ length: height }, () => DARK.repeat(width));

export const invertPixels = (pixels: Pixels): Pixels =>
  pixels.map((row) => [...row].map((pixel) => (pixel === LIT ? DARK : LIT)).join(""));

export const hasNoLitPixel = (pixels: Pixels): boolean => pixels.every((row) => !row.includes(LIT));

export const isLitPixel = (pixels: Pixels, { x, y }: Cell): boolean => pixels[y]?.[x] === LIT;

export function paintPixel(pixels: Pixels, { x, y }: Cell, value: Pixel): Pixels {
  const row = pixels[y];
  if (row === undefined || row[x] === value) return pixels;
  return pixels.with(y, row.slice(0, x) + value + row.slice(x + 1));
}

const clamp = (value: number, maximum: number) => Math.min(maximum, Math.max(0, value));

export function locatePixel(point: Cell, box: Box, size: Size): Cell {
  return {
    x: clamp(Math.floor(((point.x - box.left) / box.width) * size.width), size.width - 1),
    y: clamp(Math.floor(((point.y - box.top) / box.height) * size.height), size.height - 1),
  };
}
