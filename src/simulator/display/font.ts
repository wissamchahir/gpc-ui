import { GLYPHS } from "../font.generated.ts";
import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";

const FONT_SMALL = 0;
export const FIRST_GLYPH_CODE = 32;
export const LAST_GLYPH_CODE = 136;
const LAST_ASCII_CODE = 126;
const FIRST_SYMBOL_CODE = 127;
const SYMBOLS = ["✕", "○", "□", "△", "↑", "↓", "←", "→", "⧉", "☰"] as const;

export interface FontMetrics {
  readonly width: number;
  readonly height: number;
}

export const FONTS: readonly [FontMetrics, FontMetrics, FontMetrics] = [
  {
    width: GENERATED_CONSTANTS.OLED_FONT_SMALL_WIDTH,
    height: GENERATED_CONSTANTS.OLED_FONT_SMALL_HEIGHT,
  },
  {
    width: GENERATED_CONSTANTS.OLED_FONT_MEDIUM_WIDTH,
    height: GENERATED_CONSTANTS.OLED_FONT_MEDIUM_HEIGHT,
  },
  {
    width: GENERATED_CONSTANTS.OLED_FONT_LARGE_WIDTH,
    height: GENERATED_CONSTANTS.OLED_FONT_LARGE_HEIGHT,
  },
];

export function measureGlyphWidth(font: number): number {
  return (FONTS[font] ?? FONTS[FONT_SMALL]).width;
}

function hasGlyph(code: number): boolean {
  return code >= FIRST_GLYPH_CODE && code <= LAST_GLYPH_CODE;
}

export function drawGlyph(
  code: number,
  font: number,
  plot: (column: number, row: number, isLit: boolean) => void,
): void {
  const requestedMetrics = FONTS[font];
  const fontIndex = requestedMetrics ? font : FONT_SMALL;
  const { width, height } = requestedMetrics ?? FONTS[FONT_SMALL];
  const rows = GLYPHS[fontIndex]?.[hasGlyph(code) ? code - FIRST_GLYPH_CODE : 0] ?? [];
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++)
      plot(column, row, (((rows[row] ?? 0) >> (width - 1 - column)) & 1) === 1);
  }
}

export function readGlyphText(code: number): string {
  if (code >= FIRST_GLYPH_CODE && code <= LAST_ASCII_CODE) return String.fromCharCode(code);
  return SYMBOLS[code - FIRST_SYMBOL_CODE] ?? "?";
}
