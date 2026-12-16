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

export function paintLine(pixels: Pixels, from: Cell, to: Cell, value: Pixel): Pixels {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  return Array.from({ length: steps + 1 }, (_, step) => step / Math.max(steps, 1)).reduce(
    (painted, progress) =>
      paintPixel(
        painted,
        {
          x: Math.round(from.x + (to.x - from.x) * progress),
          y: Math.round(from.y + (to.y - from.y) * progress),
        },
        value,
      ),
    pixels,
  );
}

export function centerPixels(pixels: Pixels, size: Size): Pixels {
  const canvas = createDarkPixels(size);
  const pictureWidth = Math.max(0, ...pixels.map((row) => row.length));
  const left = Math.floor((size.width - pictureWidth) / 2);
  const top = Math.floor((size.height - pixels.length) / 2);
  return canvas.map((row, y) => {
    const source = pixels[y - top];
    if (source === undefined) return row;
    return [...row].map((pixel, x) => source[x - left] ?? pixel).join("");
  });
}

export function cropPixels(pixels: Pixels): Pixels {
  const litRows = pixels.flatMap((row, y) => (row.includes(LIT) ? [y] : []));
  const first = litRows[0];
  const last = litRows.at(-1);
  if (first === undefined || last === undefined) return [];
  const rows = pixels.slice(first, last + 1);
  const left = Math.min(...rows.map((row) => row.indexOf(LIT)).filter((index) => index >= 0));
  const right = Math.max(...rows.map((row) => row.lastIndexOf(LIT)));
  return rows.map((row) => row.slice(left, right + 1));
}

const clamp = (value: number, maximum: number) => Math.min(maximum, Math.max(0, value));

export function locatePixel(point: Cell, box: Box, size: Size): Cell {
  return {
    x: clamp(Math.floor(((point.x - box.left) / box.width) * size.width), size.width - 1),
    y: clamp(Math.floor(((point.y - box.top) / box.height) * size.height), size.height - 1),
  };
}
