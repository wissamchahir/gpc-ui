import { TEXT_SIZES } from "../menu/model.ts";
import type { FullLook, TextSize } from "../menu/model.ts";
import type { FullAnchor } from "../menu/schema/full-look.ts";
import { ANCHOR_COLUMN } from "../measure/anchor-columns.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { findFont, findGlyphRows, DEFAULT_PADDING, measureTextInk } from "../measure/layout.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";

const SCREEN_CENTER_X = OLED_WIDTH / 2;
const ICON_CENTERED_X = 56;
const ICON_INK: readonly { top: number; bottom: number }[] = [
  { top: 1, bottom: 15 },
  { top: 1, bottom: 15 },
  { top: 0, bottom: 14 },
  { top: 1, bottom: 15 },
];
const ICON_GAP = 4;
const ICON_WIDTH = 16;
const FULL_COLUMNS: Readonly<Record<FullAnchor, number>> = {
  topLeft: ANCHOR_COLUMN.LEFT,
  top: ANCHOR_COLUMN.CENTER,
  topRight: ANCHOR_COLUMN.RIGHT,
  left: ANCHOR_COLUMN.LEFT,
  center: ANCHOR_COLUMN.CENTER,
  right: ANCHOR_COLUMN.RIGHT,
  bottomLeft: ANCHOR_COLUMN.LEFT,
  bottom: ANCHOR_COLUMN.CENTER,
  bottomRight: ANCHOR_COLUMN.RIGHT,
};
const FULL_ROWS: Readonly<Record<FullAnchor, number>> = {
  topLeft: 0,
  top: 0,
  topRight: 0,
  left: 1,
  center: 1,
  right: 1,
  bottomLeft: 2,
  bottom: 2,
  bottomRight: 2,
};

function measureTextRows(text: string, font: TextSize): { top: number; bottom: number } {
  let top = findFont(font).height;
  let bottom: number | null = null;
  for (const character of text) {
    for (const [y, row] of findGlyphRows(character, font).entries()) {
      if (row === 0) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom ?? y, y);
    }
  }
  return bottom === null ? { top: 0, bottom: 0 } : { top, bottom };
}

function measureFullEdge(look: FullLook): number {
  return encodeFlag(look.hasFrame) + DEFAULT_PADDING;
}

interface FullPlaced {
  font: TextSize;
  x: number;
  y: number;
  iconX: number;
  iconY: number;
  wrapped?: { first: string; second: string; x: number; y: number };
}

export function splitIntoTwoLines(
  text: string,
  font: TextSize,
  room: number,
): [string, string] | null {
  const characters = [...text];
  const spaces = characters.flatMap((character, index) =>
    character === " " && index > 0 && index < characters.length - 1 ? [index] : [],
  );
  const findSplit = (cuts: number[], gap: number) => {
    let best: [string, string] | null = null;
    let bestWidth = Infinity;
    for (const cut of cuts) {
      const first = characters.slice(0, cut).join("").trimEnd();
      const second = characters
        .slice(cut + gap)
        .join("")
        .trimStart();
      const width = Math.max(measureTextInk(first, font).width, measureTextInk(second, font).width);
      if (first !== "" && second !== "" && width <= room && width < bestWidth) {
        best = [first, second];
        bestWidth = width;
      }
    }
    return best;
  };
  return findSplit(spaces, 1) ?? findSplit(characters.map((_, index) => index).slice(1), 0);
}

const measurePitch = (font: TextSize): number => findFont(font).height + 1;

function chooseLines(
  text: string,
  allowed: readonly TextSize[],
  room: number,
  spare: number,
): { lines: [string] | [string, string]; font: TextSize } {
  const fitting = allowed.find((size) => measureTextInk(text, size).width <= room);
  if (fitting !== undefined) return { lines: [text], font: fitting };
  for (const size of allowed) {
    const split = splitIntoTwoLines(text, size, room);
    if (split && 2 * measurePitch(size) <= spare) return { lines: split, font: size };
  }
  return { lines: [text], font: "small" };
}

export function layoutFullMessage(text: string, look: FullLook): FullPlaced {
  const edge = measureFullEdge(look);
  const room = OLED_WIDTH - 2 * edge;
  const allowed = TEXT_SIZES.slice(0, TEXT_SIZES.indexOf(look.font) + 1).reverse();
  const icon = look.icon >= 0 ? ICON_INK[look.icon] : null;
  const above = icon ? icon.bottom - icon.top + 1 + ICON_GAP : 0;
  const { lines, font: chosen } = chooseLines(text, allowed, room, OLED_HEIGHT - 2 * edge - above);
  const column = FULL_COLUMNS[look.anchor];
  const findLineX = (line: string) => {
    const ink = measureTextInk(line, chosen);
    if (column === ANCHOR_COLUMN.LEFT) return edge - ink.left;
    if (column === ANCHOR_COLUMN.RIGHT) return OLED_WIDTH - edge - ink.width - ink.left;
    return SCREEN_CENTER_X - Math.floor(ink.width / 2) - ink.left;
  };
  const rowIndex = FULL_ROWS[look.anchor];
  const lineRows = lines.map((line) => measureTextRows(line, chosen));
  const top = Math.min(...lineRows.map((rows) => rows.top));
  const bottom =
    Math.max(...lineRows.map((rows) => rows.bottom)) + (lines.length - 1) * measurePitch(chosen);
  const inkTop =
    rowIndex === 0
      ? edge + above
      : rowIndex === 2
        ? OLED_HEIGHT - 1 - edge - (bottom - top)
        : Math.floor((OLED_HEIGHT - above - (bottom - top + 1)) / 2) + above;
  const y = inkTop - top;
  const placed: FullPlaced = {
    font: chosen,
    x: findLineX(lines[0]),
    y,
    iconX:
      column === ANCHOR_COLUMN.LEFT
        ? edge
        : column === ANCHOR_COLUMN.RIGHT
          ? OLED_WIDTH - edge - ICON_WIDTH
          : ICON_CENTERED_X,
    iconY: inkTop - above - (icon?.top ?? 0),
  };
  return lines.length === 2
    ? {
        ...placed,
        wrapped: {
          first: lines[0],
          second: lines[1],
          x: findLineX(lines[1]),
          y: y + measurePitch(chosen),
        },
      }
    : placed;
}
