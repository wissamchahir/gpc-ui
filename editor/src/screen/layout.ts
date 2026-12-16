import type { Zen } from "gpc-ui/simulator/index.ts";
import { CURSOR_VARIABLE, readVariable } from "./simulator.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./size.ts";

export type ScreenPick =
  | { readonly kind: "screen" }
  | { readonly kind: "title" }
  | { readonly kind: "list" }
  | { readonly kind: "scrollbar" }
  | { readonly kind: "row"; readonly index: number };

export type Area = {
  readonly top: number;
  readonly height: number;
  readonly left: number;
  readonly width: number;
};

export type Point = { readonly x: number; readonly y: number };

type Band = { readonly top: number; readonly height: number };
type Bar = Band & { readonly left: number; readonly right: number };

export type Layout =
  | { readonly kind: "no-list" }
  | {
      readonly kind: "list";
      readonly bar: Bar;
      readonly listTop: number;
      readonly first: number;
      readonly scrollbar: Area | null;
      readonly filledRows: ReadonlySet<number>;
    };

type ListLayout = Extract<Layout, { kind: "list" }>;

const BAR_LIT_SHARE = 0.4;
const SCROLLBAR_REACH = 1;
const SCROLLBAR_GAP = 2;
const FIRST_ROW_VARIABLE = "first_visible_row";
const FULL_SCREEN: Area = { top: 0, height: SCREEN_HEIGHT, left: 0, width: SCREEN_WIDTH };

const isLit = (oled: Uint8Array, x: number, y: number): boolean => oled[y * SCREEN_WIDTH + x] !== 0;

function countLitInRow(oled: Uint8Array, row: number): number {
  let count = 0;
  for (let column = 0; column < SCREEN_WIDTH; column += 1) if (isLit(oled, column, row)) count += 1;
  return count;
}

function findLastBand(oled: Uint8Array): Band | null {
  const isBarRow = (row: number) => countLitInRow(oled, row) >= SCREEN_WIDTH * BAR_LIT_SHARE;
  let last: Band | null = null;
  let start: number | null = null;
  for (let row = 0; row <= SCREEN_HEIGHT; row += 1) {
    const isBar = row < SCREEN_HEIGHT && isBarRow(row);
    if (isBar && start === null) start = row;
    if (!isBar && start !== null) {
      last = { top: start, height: row - start };
      start = null;
    }
  }
  return last;
}

function measureBar(oled: Uint8Array, band: Band): Bar {
  let left = 0;
  while (left < SCREEN_WIDTH - 1 && !isLit(oled, left, band.top)) left += 1;
  let right = left;
  while (right < SCREEN_WIDTH - 1 && isLit(oled, right + 1, band.top)) right += 1;
  return { ...band, left, right };
}

function measureScrollbar(oled: Uint8Array, bar: Bar, listTop: number): Area | null {
  const points: Point[] = [];
  for (let x = bar.right + SCROLLBAR_GAP; x < SCREEN_WIDTH; x += 1)
    for (let y = Math.max(0, listTop); y < SCREEN_HEIGHT; y += 1)
      if (isLit(oled, x, y)) points.push({ x, y });
  if (points.length === 0) return null;
  const columns = points.map((point) => point.x);
  const rows = points.map((point) => point.y);
  const left = Math.min(...columns);
  const top = Math.min(...rows);
  return {
    left,
    width: Math.max(...columns) - left + 1,
    top,
    height: Math.max(...rows) - top + 1,
  };
}

function isRowFilled(oled: Uint8Array, bar: Bar, top: number): boolean {
  for (let y = top; y < top + bar.height; y += 1)
    for (let x = bar.left; x <= bar.right; x += 1) if (isLit(oled, x, y)) return true;
  return false;
}

function findFilledRows(oled: Uint8Array, bar: Bar, listTop: number): ReadonlySet<number> {
  const rows = new Set<number>();
  for (let top = listTop; top + bar.height <= SCREEN_HEIGHT; top += bar.height)
    if (isRowFilled(oled, bar, top)) rows.add((top - listTop) / bar.height);
  return rows;
}

export function measureLayout(zen: Zen): Layout {
  const band = findLastBand(zen.oled);
  if (band === null || band.top === 0) return { kind: "no-list" };
  const bar = measureBar(zen.oled, band);
  const first = readVariable(zen, FIRST_ROW_VARIABLE);
  const cursor = readVariable(zen, CURSOR_VARIABLE);
  if (first === null || cursor === null) return { kind: "no-list" };
  const listTop = bar.top - (cursor - first) * bar.height;
  return {
    kind: "list",
    bar,
    listTop,
    first,
    scrollbar: measureScrollbar(zen.oled, bar, listTop),
    filledRows: findFilledRows(zen.oled, bar, listTop),
  };
}

export function pickAt(layout: Layout | null, point: Point): ScreenPick {
  if (layout === null) return { kind: "screen" };
  if (layout.kind === "no-list" || point.y < layout.listTop) return { kind: "title" };
  if (layout.scrollbar !== null && point.x >= layout.scrollbar.left - SCROLLBAR_REACH)
    return { kind: "scrollbar" };
  const row = Math.floor((point.y - layout.listTop) / layout.bar.height);
  if (!layout.filledRows.has(row)) return { kind: "list" };
  return { kind: "row", index: layout.first + row };
}

function outlineList(layout: ListLayout): Area {
  const top = Math.max(0, layout.listTop);
  return {
    top,
    height: SCREEN_HEIGHT - top,
    left: layout.bar.left,
    width: layout.bar.right - layout.bar.left + 1,
  };
}

function outlineListPick(layout: ListLayout, pick: ScreenPick): Area {
  switch (pick.kind) {
    case "screen":
      return FULL_SCREEN;
    case "title":
      return { ...FULL_SCREEN, height: Math.min(layout.listTop, layout.bar.top) };
    case "scrollbar":
      return layout.scrollbar ?? FULL_SCREEN;
    case "list":
      return outlineList(layout);
    case "row":
      return {
        top: layout.listTop + (pick.index - layout.first) * layout.bar.height,
        height: layout.bar.height,
        left: layout.bar.left,
        width: layout.bar.right - layout.bar.left + 1,
      };
    default: {
      const unhandled: never = pick;
      return unhandled;
    }
  }
}

export function findOutline(layout: Layout | null, pick: ScreenPick): Area {
  if (layout === null || layout.kind === "no-list") return FULL_SCREEN;
  return outlineListPick(layout, pick);
}
