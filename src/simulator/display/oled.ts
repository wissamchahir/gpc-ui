import { BITS_PER_BYTE } from "../../gpc/integer/arithmetic.ts";
import { drawGlyph, measureGlyphWidth, readGlyphText } from "./font.ts";
import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";

export const { OLED_WIDTH, OLED_HEIGHT } = GENERATED_CONSTANTS;
const LINE_STEP_LIMIT = 1000;
export const OLED_BUFFER_LENGTH = 18;
const SPACE_CODE = 32;
const LIT_PIXEL_CHARACTER = "#";
const DARK_PIXEL_CHARACTER = ".";
const LAST_BIT_INDEX = BITS_PER_BYTE - 1;

const toPixel = (color: number): number => (color ? 1 : 0);
const toBackgroundPixel = (color: number): number => (color ? 0 : 1);
const compareByPosition = (first: TextCall, second: TextCall): number =>
  first.y - second.y || first.x - second.x;

interface TextCall {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly font: number;
  readonly codes: readonly number[];
  readonly color: number;
}

export class Oled {
  readonly pixels = new Uint8Array(OLED_WIDTH * OLED_HEIGHT);
  textCalls: TextCall[] = [];
  readonly buffer: number[] = new Array<number>(OLED_BUFFER_LENGTH).fill(SPACE_CODE);

  clear(color: number): void {
    this.pixels.fill(toPixel(color));
    this.textCalls = [];
  }

  drawPixel(column: number, row: number, color: number): void {
    if (column < 0 || row < 0 || column >= OLED_WIDTH || row >= OLED_HEIGHT) return;
    this.pixels[row * OLED_WIDTH + column] = toPixel(color);
  }

  drawLine(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    thickness: number,
    color: number,
  ): void {
    const lowOffset = -Math.floor((thickness - 1) / 2);
    const highOffset = lowOffset + thickness - 1;
    const deltaX = Math.abs(endX - startX),
      deltaY = -Math.abs(endY - startY);
    const stepX = startX < endX ? 1 : -1,
      stepY = startY < endY ? 1 : -1;
    let error = deltaX + deltaY;
    let column = startX,
      row = startY;
    for (let step = 0; step < LINE_STEP_LIMIT; step++) {
      for (let offsetY = lowOffset; offsetY <= highOffset; offsetY++)
        for (let offsetX = lowOffset; offsetX <= highOffset; offsetX++)
          this.drawPixel(column + offsetX, row + offsetY, color);
      if (column === endX && row === endY) break;
      const doubledError = 2 * error;
      if (doubledError >= deltaY) {
        error += deltaY;
        column += stepX;
      }
      if (doubledError <= deltaX) {
        error += deltaX;
        row += stepY;
      }
    }
  }

  drawRectangle(
    left: number,
    top: number,
    width: number,
    height: number,
    isFilled: boolean,
    color: number,
  ): void {
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        if (isFilled || column === 0 || row === 0 || column === width - 1 || row === height - 1)
          this.drawPixel(left + column, top + row, color);
      }
    }
  }

  drawCircle(
    centerX: number,
    centerY: number,
    radius: number,
    isFilled: boolean,
    color: number,
  ): void {
    if (isFilled) {
      for (let deltaY = -radius; deltaY <= radius; deltaY++) {
        const span = Math.floor(Math.sqrt((radius + 0.5) * (radius + 0.5) - deltaY * deltaY));
        for (let deltaX = -span; deltaX <= span; deltaX++)
          this.drawPixel(centerX + deltaX, centerY + deltaY, color);
      }
      return;
    }
    let column = radius,
      row = 0,
      decision = 1 - radius;
    while (column >= row) {
      const octants = [
        [column, row],
        [row, column],
        [-row, column],
        [-column, row],
        [-column, -row],
        [-row, -column],
        [row, -column],
        [column, -row],
      ] as const;
      for (const [offsetX, offsetY] of octants)
        this.drawPixel(centerX + offsetX, centerY + offsetY, color);
      row++;
      if (decision < 0) decision += 2 * row + 1;
      else {
        column--;
        decision += 2 * (row - column) + 1;
      }
    }
  }

  drawText(left: number, top: number, font: number, codes: readonly number[], color: number): void {
    const advance = measureGlyphWidth(font);
    const paper = toBackgroundPixel(color);
    codes.forEach((code, index) => {
      drawGlyph(code, font, (pixelX, pixelY, isLit) =>
        this.drawPixel(left + index * advance + pixelX, top + pixelY, isLit ? color : paper),
      );
    });
    this.textCalls.push({
      x: left,
      y: top,
      text: codes.map(readGlyphText).join(""),
      font,
      codes,
      color,
    });
  }

  drawImage(
    left: number,
    top: number,
    color: number,
    shouldClearBackground: boolean,
    width: number,
    height: number,
    bytes: readonly number[],
  ): void {
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const bit = row * width + column;
        const byte = bytes[Math.floor(bit / BITS_PER_BYTE)] ?? 0;
        const isLit = ((byte >> (LAST_BIT_INDEX - (bit % BITS_PER_BYTE))) & 1) === 1;
        if (isLit) this.drawPixel(left + column, top + row, color);
        else if (shouldClearBackground)
          this.drawPixel(left + column, top + row, toBackgroundPixel(color));
      }
    }
  }

  readSortedText(): string[] {
    return [...this.textCalls].sort(compareByPosition).map((call) => call.text);
  }

  readAscii(): string {
    const lines: string[] = [];
    for (let pixelRow = 0; pixelRow < OLED_HEIGHT; pixelRow++) {
      let row = "";
      for (let column = 0; column < OLED_WIDTH; column++)
        row += this.pixels[pixelRow * OLED_WIDTH + column]
          ? LIT_PIXEL_CHARACTER
          : DARK_PIXEL_CHARACTER;
      lines.push(row);
    }
    return lines.join("\n");
  }
}
