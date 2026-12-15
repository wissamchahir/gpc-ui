import type { ResolvedMenu, ScreenModel } from "../resolve/model.ts";
import { ANCHOR_COLUMN } from "../measure/anchor-columns.ts";
import { DEFAULT_CELL_SPAN } from "../measure/cell-span.ts";
import { countPanelCharacters } from "./characters.ts";
import { findSettingIndex } from "../lookup/setting-index.ts";
import type { PanelCell, Reading } from "./cell.ts";
import { readScreenOption } from "../screens/read.ts";
import { DASHBOARD_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";

const ALIGN_INDEX: Readonly<Record<string, number>> = {
  left: ANCHOR_COLUMN.LEFT,
  center: ANCHOR_COLUMN.CENTER,
  right: ANCHOR_COLUMN.RIGHT,
};

function readAlignIndex(align: string): number {
  const index = ALIGN_INDEX[align];
  if (index === undefined) throw new Error(`"${align}" is not a column alignment`);
  return index;
}

function readRowCell(row: readonly PanelCell[], index: number): PanelCell {
  const cell = row[index];
  if (cell === undefined) throw new Error(`a table row has no cell ${index}`);
  return cell;
}

type PanelColumn = { title: string; align: number; characters: number; before: number };

type PanelScreen = {
  cells: PanelCell[];
  columns: PanelColumn[];
  across: number;
  characters: number;
  slots: number;
};

function findSettingItem(menu: ResolvedMenu, identifier: unknown): number {
  const item = findSettingIndex(menu, String(identifier));
  if (item === undefined)
    throw new Error(
      `a table or dashboard shows a setting of the menu by its id; there is none called "${String(identifier)}"`,
    );
  return item;
}

function readPanelCell(menu: ResolvedMenu, given: unknown): PanelCell {
  if (typeof given === "object" && given !== null && "setting" in given)
    return { text: "", item: findSettingItem(menu, given.setting) + 1 };
  if (typeof given === "object" && given !== null && "value" in given)
    return { text: "", item: 0, reading: given as Reading };
  return { text: String(given), item: 0 };
}

function readTableScreen(
  menu: ResolvedMenu,
  screen: ScreenModel,
  firstColumn: number,
): PanelScreen {
  const source = screen.source as {
    columns: (string | { title?: string; align?: string })[];
    rows: unknown[][];
  };
  const rows = source.rows.map((row) => row.map((cell) => readPanelCell(menu, cell)));
  const columns: PanelColumn[] = [];
  let before = 0;
  source.columns.forEach((given, index) => {
    const specification = typeof given === "string" ? { title: given } : given;
    const title = specification.title ?? "";
    const includeTitle = readScreenOption(screen, "header", "shown") ? title.length : 0;
    const widest = Math.max(
      includeTitle,
      ...rows.map((row) => countPanelCharacters(menu, readRowCell(row, index))),
    );
    columns.push({
      title,
      align: readAlignIndex(specification.align ?? (index === 0 ? "left" : "right")),
      characters: widest,
      before,
    });
    before += widest;
  });
  const cells = rows.flatMap((row) =>
    row.map((cell, index) => ({ ...cell, column: firstColumn + index })),
  );
  return { cells, columns, across: source.columns.length, characters: before, slots: 0 };
}

function readDashboardScreen(menu: ResolvedMenu, screen: ScreenModel): PanelScreen {
  const source = screen.source as {
    tiles: { label?: string; setting?: string; value?: string; span?: number }[];
  };
  const width = readScreenOption(screen, "tiles", "columns");
  const cells: PanelCell[] = [];
  let position = 0;
  for (const tile of source.tiles) {
    const span = Math.min(width, tile.span ?? DEFAULT_CELL_SPAN);
    if ((position % width) + span > width) position += width - (position % width);
    cells.push({
      ...readPanelCell(menu, tile),
      text: String(tile.label ?? ""),
      span,
      position,
    });
    position += span;
  }
  return { cells, columns: [], across: 0, characters: 0, slots: position };
}

function readPanelScreen(
  menu: ResolvedMenu,
  screen: ScreenModel,
  firstColumn: number,
): PanelScreen {
  if (screen.kind === TABLE_SCREEN_KIND) return readTableScreen(menu, screen, firstColumn);
  if (screen.kind === DASHBOARD_SCREEN_KIND) return readDashboardScreen(menu, screen);
  return { cells: [], columns: [], across: 0, characters: 0, slots: 0 };
}

export function readPanelData(menu: ResolvedMenu) {
  let cells: PanelCell[] = [];
  let columns: PanelColumn[] = [];
  const first: number[] = [];
  const column: number[] = [];
  const across: number[] = [];
  const characters: number[] = [];
  const slots: number[] = [];
  for (const screen of menu.screens) {
    first.push(cells.length);
    column.push(columns.length);
    const read = readPanelScreen(menu, screen, columns.length);
    cells = cells.concat(read.cells);
    columns = columns.concat(read.columns);
    slots.push(read.slots);
    across.push(read.across);
    characters.push(read.characters);
  }
  return { cells, columns, first, column, across, characters, slots };
}
