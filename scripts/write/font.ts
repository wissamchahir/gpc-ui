import { readFileSync, writeFileSync } from "node:fs";
import { SYMBOLS, drawSymbol } from "./font/draw-symbol.ts";

const SOURCE = new URL("../../vendor/stm32-ssd1306/ssd1306_fonts.c", import.meta.url);
const FONT_WORD_BITS = 16;
const HEXADECIMAL_RADIX = 16;
const FIRST_PRINTABLE_CODE = 32;
const LAST_PRINTABLE_CODE = "~".charCodeAt(0);
const ZERO_GLYPH_INDEX = "0".charCodeAt(0) - FIRST_PRINTABLE_CODE;
interface Font {
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

const FONTS: readonly Font[] = [
  { name: "Font7x10", width: 7, height: 10 },
  { name: "Font11x18", width: 11, height: 18 },
  { name: "Font16x26", width: 16, height: 26 },
];

const readCharacters = (source: string, { name, width, height }: Font): number[][] => {
  const start = source.indexOf(`${name} [] = {`);
  const words = [
    ...source.slice(start, source.indexOf("};", start)).matchAll(/0x([0-9A-Fa-f]{4})/g),
  ].map(([, hexadecimal]) => {
    if (hexadecimal === undefined) throw new Error("The font word has no digits.");
    return parseInt(hexadecimal, HEXADECIMAL_RADIX);
  });
  return Array.from({ length: words.length / height }, (_, index) =>
    words
      .slice(index * height, (index + 1) * height)
      .map((word) => word >> (FONT_WORD_BITS - width)),
  );
};

const fontSource = readFileSync(SOURCE, "utf8");
const glyphs = FONTS.map((font) => {
  const { width, height } = font;
  const printable = readCharacters(fontSource, font);
  const zeroGlyph = printable[ZERO_GLYPH_INDEX];
  if (zeroGlyph === undefined) throw new Error("The font has no zero glyph.");
  return [...printable, ...SYMBOLS.map((kind) => drawSymbol(kind, width, height, zeroGlyph))];
});
const body = glyphs
  .map(
    (fontGlyphs) => `  [\n${fontGlyphs.map((rows) => `    [${rows.join(",")}],`).join("\n")}\n  ],`,
  )
  .join("\n");
writeFileSync(
  new URL("../../src/simulator/font.generated.ts", import.meta.url),
  `export const GLYPHS: number[][][] = [
${body}
];
`,
);
const lastCode = LAST_PRINTABLE_CODE + SYMBOLS.length;
console.log(`Wrote the three fonts, codes ${FIRST_PRINTABLE_CODE} to ${lastCode}.`);
