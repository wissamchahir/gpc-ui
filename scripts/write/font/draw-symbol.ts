export const SYMBOLS = [
  "cross",
  "circle",
  "square",
  "triangle",
  "up",
  "down",
  "left",
  "right",
  "copy",
  "menu",
] as const;

type SymbolName = (typeof SYMBOLS)[number];

const DEGREES_PER_TURN = 360;
const DEGREES_PER_HALF_TURN = DEGREES_PER_TURN / 2;
const CIRCLE_STEP_DEGREES = 2;
const ARROW_HEAD_SIDE_DIVISOR = 3;

const rasterizePixels = (pixels: ReadonlySet<string>, width: number, height: number): number[] =>
  Array.from({ length: height }, (_, y) => {
    let bits = 0;
    for (let x = 0; x < width; x++) bits = (bits << 1) | (pixels.has(`${x},${y}`) ? 1 : 0);
    return bits;
  });

export function drawSymbol(
  kind: SymbolName,
  width: number,
  height: number,
  digit: readonly number[],
): number[] {
  const litRows = digit.flatMap((row, rowIndex) => (row ? [rowIndex] : []));
  const top = litRows[0] ?? NaN;
  const bottom = litRows[litRows.length - 1] ?? NaN;
  const side = Math.min(width - 1, bottom - top + 1);
  const left = Math.floor((width - side) / 2);
  const last = side - 1;
  const middle = Math.floor(last / 2);
  const pixels = new Set<string>();
  const plotPixel = (x: number, y: number): void => {
    pixels.add(`${left + Math.round(x)},${top + Math.round(y)}`);
  };
  const drawLine = (startX: number, startY: number, endX: number, endY: number) => {
    const steps = Math.max(Math.abs(endX - startX), Math.abs(endY - startY), 1);
    for (let step = 0; step <= steps; step++)
      plotPixel(
        startX + ((endX - startX) * step) / steps,
        startY + ((endY - startY) * step) / steps,
      );
  };
  const drawBox = (startX: number, startY: number, endX: number, endY: number) => {
    drawLine(startX, startY, endX, startY);
    drawLine(endX, startY, endX, endY);
    drawLine(endX, endY, startX, endY);
    drawLine(startX, endY, startX, startY);
  };
  const arrowHeadSize = Math.max(1, Math.floor(side / ARROW_HEAD_SIDE_DIVISOR));
  switch (kind) {
    case "cross":
      drawLine(0, 0, last, last);
      drawLine(last, 0, 0, last);
      break;
    case "circle":
      for (let angle = 0; angle < DEGREES_PER_TURN; angle += CIRCLE_STEP_DEGREES) {
        const radians = (angle * Math.PI) / DEGREES_PER_HALF_TURN;
        const radius = last / 2;
        plotPixel(radius + radius * Math.cos(radians), radius + radius * Math.sin(radians));
      }
      break;
    case "square":
      drawBox(0, 0, last, last);
      break;
    case "triangle":
      drawLine(last / 2, 0, 0, last);
      drawLine(last / 2, 0, last, last);
      drawLine(0, last, last, last);
      break;
    case "up":
      drawLine(middle, 0, middle, last);
      drawLine(middle, 0, middle - arrowHeadSize, arrowHeadSize);
      drawLine(middle, 0, middle + arrowHeadSize, arrowHeadSize);
      break;
    case "down":
      drawLine(middle, 0, middle, last);
      drawLine(middle, last, middle - arrowHeadSize, last - arrowHeadSize);
      drawLine(middle, last, middle + arrowHeadSize, last - arrowHeadSize);
      break;
    case "left":
      drawLine(0, middle, last, middle);
      drawLine(0, middle, arrowHeadSize, middle - arrowHeadSize);
      drawLine(0, middle, arrowHeadSize, middle + arrowHeadSize);
      break;
    case "right":
      drawLine(0, middle, last, middle);
      drawLine(last, middle, last - arrowHeadSize, middle - arrowHeadSize);
      drawLine(last, middle, last - arrowHeadSize, middle + arrowHeadSize);
      break;
    case "copy":
      drawBox(0, arrowHeadSize, last - arrowHeadSize, last);
      drawBox(arrowHeadSize, 0, last, last - arrowHeadSize);
      break;
    case "menu":
      for (const row of [0, middle, last]) drawLine(0, row, last, row);
      break;
    default:
      return kind satisfies never;
  }
  return rasterizePixels(pixels, width, height);
}
