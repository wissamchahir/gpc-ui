import { GLYPHS } from "../../simulator/font.generated.ts";
import { FIRST_GLYPH_CODE, FONTS, LAST_GLYPH_CODE } from "../../simulator/display/font.ts";
import { FONT_CELL } from "../menu/measure/geometry.ts";
import { TEXT_SIZES } from "../menu/model.ts";
import type { TextSize } from "../menu/model.ts";

export type Align = "left" | "center" | "right";

export type Width = number | "fill" | "auto";

export const INK: Readonly<
  Record<
    TextSize,
    { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
  >
> = {
  small: { left: 1, right: 1, top: 0, bottom: 7 },
  medium: { left: 1, right: 2, top: 1, bottom: 14 },
  large: { left: 2, right: 0, top: 0, bottom: 20 },
};

export const DEFAULT_PADDING = 4;
export interface Slot {
  x: number;
  width: number;
}

const VALUE_CHARACTERS = [
  ..."0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz%+-./:",
];

export function findFont(font: TextSize) {
  const face = FONTS[TEXT_SIZES.indexOf(font)];
  if (face === undefined) throw new Error(`No font for size ${font}`);
  return face;
}

export function findGlyphRows(character: string, font: TextSize) {
  const code = character.charCodeAt(0);
  const glyphs = GLYPHS[TEXT_SIZES.indexOf(font)];
  const rows =
    glyphs?.[code >= FIRST_GLYPH_CODE && code <= LAST_GLYPH_CODE ? code - FIRST_GLYPH_CODE : 0];
  if (rows === undefined) throw new Error(`No glyph for ${character} at size ${font}`);
  return rows;
}

function findGlyphColumns(character: string, font: TextSize): [number, number] | null {
  const rows = findGlyphRows(character, font);
  const width = findFont(font).width;
  const lit = rows.reduce((all, row) => all | row, 0);
  if (lit === 0) return null;
  let first = 0;
  while (!((lit >> (width - 1 - first)) & 1)) first++;
  let last = width - 1;
  while (!((lit >> (width - 1 - last)) & 1)) last--;
  return [first, last];
}

export function measureTextInk(
  characters: string,
  font: TextSize,
): { left: number; width: number } {
  const width = findFont(font).width;
  let first: number | null = null;
  let last = 0;
  for (const [index, character] of [...characters].entries()) {
    const columns = findGlyphColumns(character, font);
    if (!columns) continue;
    if (first === null) first = index * width + columns[0];
    last = index * width + columns[1];
  }
  return first === null ? { left: 0, width: 0 } : { left: first, width: last - first + 1 };
}

function measureValueInk(font: TextSize): { left: number; right: number } {
  const fontWidth = findFont(font).width;
  const shown = VALUE_CHARACTERS.flatMap((character) => {
    const columns = findGlyphColumns(character, font);
    return columns ? [columns] : [];
  });
  const left = Math.min(...shown.map(([first]) => first));
  const right = Math.min(...shown.map(([, last]) => fontWidth - 1 - last));
  return { left, right };
}

const VALUE_INK: Readonly<Record<TextSize, { readonly left: number; readonly right: number }>> = {
  small: measureValueInk("small"),
  medium: measureValueInk("medium"),
  large: measureValueInk("large"),
};

export function measureInkWidth(characters: number, font: TextSize): number {
  if (characters <= 0) return 0;
  return characters * FONT_CELL[font].width - VALUE_INK[font].left - VALUE_INK[font].right;
}

interface Placeable {
  width: Width;
  content: number;
}

const readBaseWidth = (item: Placeable) =>
  typeof item.width === "number" ? item.width : item.content;

export function placeItems<Item extends Placeable>(
  items: Item[],
  left: number,
  right: number,
  gap: number,
): { item: Item; slot: Slot }[] | string {
  const room = right - left + 1 - gap * (items.length - 1);
  const used = items.reduce((total, item) => total + readBaseWidth(item), 0);
  const fills = items.filter((item) => item.width === "fill").length;
  const spare = room - used;
  if (spare < 0)
    return `they need ${used + gap * (items.length - 1)} pixels and there are ${right - left + 1}`;
  let given = 0;
  let x = left;
  return items.map((item) => {
    let width = readBaseWidth(item);
    if (item.width === "fill") {
      width += Math.floor(spare / fills) + (given < spare % fills ? 1 : 0);
      given++;
    }
    const slot = { x, width };
    x += width + gap;
    return { item, slot };
  });
}

export function place(
  items: Placeable[],
  left: number,
  right: number,
  gap: number,
): Slot[] | string {
  const placed = placeItems(items, left, right, gap);
  return typeof placed === "string" ? placed : placed.map(({ slot }) => slot);
}

export function alignIn(slot: Slot, width: number, align: Align): number {
  switch (align) {
    case "left":
      return slot.x;
    case "right":
      return slot.x + slot.width - width;
    case "center":
      return slot.x + Math.floor((slot.width - width) / 2);
    default: {
      const unhandledAlign: never = align;
      return unhandledAlign;
    }
  }
}

export function findPrintX(inkX: number, characters: string, font: TextSize): number {
  return inkX - measureTextInk(characters, font).left;
}

export const SHIFT_BY_ALIGN: Readonly<Record<Align, number>> = { right: 0, center: 1, left: 2 };

function findAnchorAround(slot: Slot, align: Align, left: number, right: number): number {
  switch (align) {
    case "right":
      return slot.x + slot.width + right;
    case "left":
      return slot.x - left;
    case "center":
      return slot.x + Math.floor((slot.width + right - left) / 2);
    default: {
      const unhandledAlign: never = align;
      return unhandledAlign;
    }
  }
}

export function findValueAnchor(slot: Slot, align: Align, font: TextSize): number {
  return findAnchorAround(slot, align, VALUE_INK[font].left, VALUE_INK[font].right);
}

export function findBarAnchor(slot: Slot, align: Align): number {
  return findAnchorAround(slot, align, 0, 0);
}
