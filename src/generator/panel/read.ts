import { FONT_CELL, formatNumber, measureListTop } from "../menu/measure/geometry.ts";
import { readRoll } from "../menu/values/roll.ts";
import type { ListStyle } from "../menu/schema/style.ts";
import type { Setting, TextSize } from "../menu/model.ts";
import {
  INK,
  DEFAULT_PADDING,
  SHIFT_BY_ALIGN,
  alignIn,
  findBarAnchor,
  findValueAnchor,
  measureInkWidth,
  place,
  placeItems,
  findPrintX,
  measureTextInk,
} from "../measure/layout.ts";
import type { Align, Slot, Width } from "../measure/layout.ts";
import { BAR_CHARACTERS, DEFAULT_READING_DIGITS } from "./reading-characters.ts";
import {
  MAXIMUM_UNIT_LENGTH,
  PROFILE_NAME_CHARACTERS,
  STORED_MAXIMUM,
  STORED_MINIMUM,
  TEXT_LINES,
} from "../menu/limits.ts";
import type { DashboardFile } from "../dashboard/schema.ts";
import type { PanelValueFile } from "../menu/schema/item/panel-value.ts";
import type { TableFile } from "../table/schema.ts";
import { checkTextFits, describeTooLong } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";
import type { ValueWords } from "../words/read.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";

type TableColumnFile = Exclude<TableFile["columns"][number], string>;
type CellFile = TableFile["rows"][number][number];
type TileFile = DashboardFile["tiles"][number];

type Source = { setting: number } | { info: number };

interface PanelCell {
  kind: "text" | "value" | "frame";
  x: number;
  y: number;
  font: TextSize;
  text: string;
  source: Source | null;
  shift: number;
  width: number;
}

interface DashboardTile {
  label: string;
  value: PanelValue;
  span: number;
  where: Path;
}

interface PlacedColumn {
  item: { title: string; align: Align };
  slot: Slot;
}

interface PanelBand {
  cells: PanelCell[];
  rule: number;
}

export interface Panel {
  header: PanelBand | null;
  bands: PanelBand[];
  top: number;
  bodyY: number;
  pitch: number;
  visible: number;
  columnRules: number[];
  ruleTop: number;
  ruleBottom: number;
}

export interface PanelContext {
  reportProblem: (where: Path, message: string) => void;
  say: (text: string) => string;
  checkText: (text: string, where: Path) => void;
  findSetting: (id: string) => number;
  settings: Setting[];
  addInfo: (specification: {
    label: string;
    variable: string;
    variablePath: Path;
    style: "number" | "bar" | "switch";
    minimum: number;
    maximum: number;
    unit: string;
  }) => number;
  style: ListStyle;
  words: ValueWords;
}

const SETTING_VALUE_KEYS: readonly string[] = ["setting", "label", "span"];
const AUTO_FONTS: readonly TextSize[] = ["large", "medium", "small"];
const AUTOMATIC_FONT = "auto";
const BAR_PADDING = 3;
const LAST_ROW = OLED_HEIGHT - 1;
const LAST_COLUMN = OLED_WIDTH - 1;
const SCROLLBAR_ROOM = 4;
const MINIMUM_COLUMN_RULE_GAP = 3;
const COLUMN_RULE_OVERHANG = 2;
const TILE_INSET = 3;
const TILE_LABEL_GAP = 3;
const TILE_LABEL_HEIGHT = INK.small.bottom + 1 + TILE_LABEL_GAP;
const MINIMUM_TILE_PITCH_GAP = 3;
const UNBOUNDED_TOP = 99;
const BAR_TOP = 1;
const BAR_BOTTOM_TRIM = 3;
const DEFAULT_TEXT_COLUMNS = 2;
const TEXT_COLUMNS_LEFT = 2;
const TEXT_COLUMNS_RIGHT = 125;
const TEXT_COLUMNS_SCROLLING_RIGHT = 119;
const DEFAULT_TEXT_COLUMNS_GAP = 6;
const FALLBACK_TEXT_SLOT: Slot = { x: TEXT_COLUMNS_LEFT, width: 0 };

interface PanelValue {
  source: Source;
  characters: number;
  isBar: boolean;
}

function countSettingCharacters(setting: Setting, words: ValueWords): number {
  switch (setting.style) {
    case "switch":
      return words.switchCharacters;
    case "choice":
      return Math.max(...setting.options.map((option) => option.length));
    case "several":
      return String(setting.options.length).length + 1 + words.pickedCharacters;
    case "range":
      return (
        formatNumber(setting.minimum, setting.decimals).length +
        1 +
        formatNumber(setting.maximum, setting.decimals).length +
        setting.unit.length
      );
    case "profile":
      return PROFILE_NAME_CHARACTERS;
    case "bar":
    case "number":
      return (
        Math.max(
          formatNumber(setting.minimum, setting.decimals).length,
          formatNumber(setting.maximum, setting.decimals).length,
        ) + setting.unit.length
      );
    default: {
      const unreachable: never = setting.style;
      return unreachable;
    }
  }
}

function measureValueInkWidth(value: PanelValue, font: TextSize): number {
  return value.isBar
    ? FONT_CELL[font].width * BAR_CHARACTERS + BAR_PADDING
    : measureInkWidth(value.characters, font);
}

function findValueCellAnchor(slot: Slot, align: Align, font: TextSize, value: PanelValue): number {
  return value.isBar ? findBarAnchor(slot, align) : findValueAnchor(slot, align, font);
}

function readValue(
  given: PanelValueFile,
  label: string,
  where: Path,
  context: PanelContext,
): PanelValue | null {
  const { reportProblem } = context;
  if (given.setting !== undefined) {
    const extra = Object.keys(given).filter((key) => !SETTING_VALUE_KEYS.includes(key));
    for (const key of extra)
      reportProblem(
        [...where, key],
        "A setting shows the way its menu row does, so this does nothing. Take it out.",
      );
    const index = context.findSetting(given.setting.toLowerCase());
    const setting = index < 0 ? undefined : context.settings[index];
    if (setting === undefined) {
      reportProblem(
        [...where, "setting"],
        `There's no setting called "${given.setting}". Pick a setting in the menu.`,
      );
      return null;
    }
    return {
      source: { setting: index },
      characters: countSettingCharacters(setting, context.words),
      isBar: setting.style === "bar",
    };
  }
  const { value: variable, bar, onOff, digits = DEFAULT_READING_DIGITS } = given;
  if (variable === undefined) {
    reportProblem(
      where,
      `Pick a ${mention("setting")}, or name a variable from your own code in ${mention("value")}, like "my_kills".`,
    );
    return null;
  }
  const unit = given.unit ?? "";
  const unitPath = [...where, "unit"];
  if (given.unit !== undefined) checkTextFits(unit, unitPath, MAXIMUM_UNIT_LENGTH, reportProblem);
  let style: "number" | "bar" | "switch" = "number";
  let minimum = STORED_MINIMUM;
  let maximum = STORED_MAXIMUM;
  if (bar !== undefined && onOff)
    reportProblem(
      [...where, "onOff"],
      `This shows a ${mention("bar")}, so it can't be on or off too. Take out one.`,
    );
  if (bar !== undefined) {
    style = "bar";
    const [low, high] = bar;
    if (low >= high)
      reportProblem(
        [...where, "bar"],
        "The minimum is not below the maximum. Use two whole numbers, smallest first.",
      );
    else [minimum, maximum] = bar;
    if (unit) reportProblem(unitPath, "A bar has no number to put a unit on. Take out the unit.");
  } else if (onOff) {
    style = "switch";
    minimum = 0;
    maximum = 1;
    if (unit) reportProblem(unitPath, "On and off have no unit. Take out the unit.");
  }
  const info = context.addInfo({
    label,
    variable,
    variablePath: [...where, "value"],
    style,
    minimum,
    maximum,
    unit,
  });
  const characters = style === "switch" ? context.words.switchCharacters : digits + unit.length;
  return { source: { info }, characters, isBar: style === "bar" };
}

function canFit(y: number, font: TextSize): boolean {
  return y + FONT_CELL[font].height - 1 <= LAST_ROW;
}

function findRuleOffset(pitch: number, font: TextSize): number {
  const { top, bottom } = INK[font];
  return bottom + 1 + Math.floor((pitch + top - bottom - 2) / 2);
}

function buildFillColumns(count: number): { width: "fill"; content: number }[] {
  return Array.from({ length: count }, () => ({ width: "fill" as const, content: 0 }));
}

function buildTextCell(text: string, slot: Slot, align: Align, font: TextSize, y = 0): PanelCell {
  return {
    kind: "text",
    x: findPrintX(alignIn(slot, measureTextInk(text, font).width, align), text, font),
    y,
    font,
    text,
    source: null,
    shift: 0,
    width: 0,
  };
}

interface TableColumn {
  title: string;
  align: Align;
  width: Width;
}

type ReadCell = { text: string } | PanelValue;

interface RowFit {
  font: TextSize;
  pitch: number;
  visible: number;
}

interface TableLayout {
  where: Path;
  fontPath: Path;
  lines: NonNullable<TableFile["lines"]>;
  gap: number;
  padding: number;
  hasHeader: boolean;
  columns: TableColumn[];
  rows: ReadCell[][];
  top: number;
  headerPitch: number;
  bodyY: number;
}

const areRowsRuled = (lines: TableLayout["lines"]) => lines === "rows" || lines === "all";
const areColumnsRuled = (lines: TableLayout["lines"]) => lines === "columns" || lines === "all";

function readTableColumn(
  given: string | TableColumnFile,
  columnIndex: number,
  where: Path,
  context: PanelContext,
): TableColumn {
  const columnPath = [...where, "columns", columnIndex];
  const specification: TableColumnFile = typeof given === "string" ? { title: given } : given;
  const title = specification.title === undefined ? "" : context.say(specification.title);
  if (specification.title !== undefined)
    context.checkText(title, typeof given === "string" ? columnPath : [...columnPath, "title"]);
  return {
    title,
    align: specification.align ?? (columnIndex === 0 ? "left" : "right"),
    width: specification.width ?? (columnIndex === 0 ? "fill" : "auto"),
  };
}

function readHasHeader(
  item: TableFile,
  columns: TableColumn[],
  where: Path,
  reportProblem: PanelContext["reportProblem"],
): boolean {
  const isTitled = columns.some((column) => column.title !== "");
  const hasHeader = item.header ?? isTitled;
  if (hasHeader && !isTitled)
    reportProblem(
      [...where, "header"],
      "The header shows column titles, and no column has one. Add a title to a column, or take out the header.",
    );
  return hasHeader;
}

function readTableCell(
  cell: CellFile,
  row: CellFile[],
  position: { rowIndex: number; cellIndex: number },
  at: Path,
  context: PanelContext,
): ReadCell {
  const { rowIndex, cellIndex } = position;
  const here = [...at, cellIndex];
  if (typeof cell === "number") return { text: String(cell) };
  if (typeof cell === "string") {
    const text = context.say(cell);
    context.checkText(text, here);
    return { text };
  }
  if (cellIndex === 0)
    context.reportProblem(
      here,
      "The first column is the row's label. Put values in the columns after it.",
    );
  const label = typeof row[0] === "string" ? row[0] : `row ${rowIndex + 1}`;
  return readValue(cell, label, here, context) ?? { text: " " };
}

function readTableRows(
  item: TableFile,
  where: Path,
  columns: TableColumn[],
  context: PanelContext,
): ReadCell[][] {
  return item.rows.map((row, rowIndex) => {
    const at = [...where, "rows", rowIndex];
    if (row.length !== columns.length) {
      context.reportProblem(
        at,
        `This row has ${row.length} cells, and the table has ${columns.length} columns. Give one cell for each column.`,
      );
      return columns.map(() => ({ text: " " }));
    }
    return row.map((cell, cellIndex) =>
      readTableCell(cell, row, { rowIndex, cellIndex }, at, context),
    );
  });
}

function countShownRows(bodyY: number, rowPitch: number, isShown: (y: number) => boolean): number {
  let count = 0;
  while (isShown(bodyY + count * rowPitch)) count++;
  return count;
}

function chooseRowFit(
  layout: TableLayout,
  font: TextSize,
  givenFont: TextSize | undefined,
): RowFit {
  const { rows, bodyY, lines } = layout;
  const rulePitch = areRowsRuled(lines) ? 1 : 0;
  const pitch = FONT_CELL[font].row + rulePitch;
  const visible = countShownRows(bodyY, pitch, (y) => canFit(y, font));
  if (visible >= 2 || rows.length <= 1 || font === "small") return { font, pitch, visible };
  if (givenFont === undefined) {
    const smallPitch = FONT_CELL.small.row + rulePitch;
    return {
      font: "small",
      pitch: smallPitch,
      visible: countShownRows(bodyY, smallPitch, (y) => canFit(y, "small")),
    };
  }
  const hasAnyBar = rows.some((row) => row.some((cell) => !("text" in cell) && cell.isBar));
  const bottom = Math.max(
    INK[font].bottom,
    hasAnyBar ? FONT_CELL[font].height - BAR_BOTTOM_TRIM : 0,
  );
  const closePitch = bottom - INK[font].top + BAR_BOTTOM_TRIM + rulePitch;
  const closeVisible = countShownRows(bodyY, closePitch, (y) => y + bottom <= LAST_ROW);
  return closeVisible > visible
    ? { font, pitch: closePitch, visible: closeVisible }
    : { font, pitch, visible };
}

function placeTableColumns(
  layout: TableLayout,
  fit: RowFit,
  reportProblem: PanelContext["reportProblem"],
): PlacedColumn[] | null {
  const { where, columns, rows, padding, gap, hasHeader } = layout;
  const { font, visible } = fit;
  const hasScrollbar = rows.length > visible;
  const right = LAST_COLUMN - padding - (hasScrollbar ? SCROLLBAR_ROOM : 0);
  const measureCellInk = (cell: ReadCell) =>
    "text" in cell ? measureTextInk(cell.text, font).width : measureValueInkWidth(cell, font);
  const measureWidestCell = (column: { title: string }, columnIndex: number) =>
    rows.reduce(
      (most, row) => {
        const cell = row[columnIndex];
        return cell === undefined ? most : Math.max(most, measureCellInk(cell));
      },
      hasHeader ? measureTextInk(column.title, "small").width : 0,
    );
  const placedColumns = placeItems(
    columns.map((column, columnIndex) => ({
      ...column,
      content: measureWidestCell(column, columnIndex),
    })),
    padding,
    right,
    gap,
  );
  if (typeof placedColumns === "string") {
    reportProblem(
      [...where, "columns"],
      `The columns need ${placedColumns}. Shorten the text, or use a smaller ${mention("font")} or ${mention("gap")}.`,
    );
    return null;
  }
  placedColumns.forEach(({ item: column, slot }, columnIndex) => {
    if (column.content > slot.width)
      reportProblem(
        [...where, "columns", columnIndex],
        `The column is ${slot.width} pixels wide, and what it holds takes ${column.content}. Give it a wider ${mention("width")}, or shorten the cells.`,
      );
  });
  return placedColumns;
}

function buildColumnRules(
  layout: TableLayout,
  fit: RowFit,
  placedColumns: PlacedColumn[],
  reportProblem: PanelContext["reportProblem"],
): Pick<Panel, "columnRules" | "ruleTop" | "ruleBottom"> {
  const { where, lines, gap, top, bodyY, rows } = layout;
  if (!areColumnsRuled(lines)) return { columnRules: [], ruleTop: 0, ruleBottom: 0 };
  if (gap < MINIMUM_COLUMN_RULE_GAP)
    reportProblem(
      [...where, "gap"],
      `Lines between columns need a gap of at least ${MINIMUM_COLUMN_RULE_GAP} pixels, and this is ${gap}. Use a bigger gap.`,
    );
  const shown = Math.min(fit.visible, rows.length);
  return {
    columnRules: placedColumns
      .slice(0, -1)
      .map(({ slot }) => slot.x + slot.width + Math.floor(gap / 2)),
    ruleTop: top - COLUMN_RULE_OVERHANG,
    ruleBottom: Math.min(
      LAST_ROW,
      bodyY + (shown - 1) * fit.pitch + FONT_CELL[fit.font].height - 1,
    ),
  };
}

function buildTablePanel(
  layout: TableLayout,
  fit: RowFit,
  placedColumns: PlacedColumn[],
  reportProblem: PanelContext["reportProblem"],
): Panel {
  const { lines, hasHeader, rows, top, headerPitch, bodyY } = layout;
  const { font, pitch, visible } = fit;
  const buildCell = (read: ReadCell, { item: column, slot }: PlacedColumn): PanelCell =>
    "text" in read
      ? buildTextCell(read.text, slot, column.align, font)
      : {
          kind: "value",
          x: findValueCellAnchor(slot, column.align, font, read),
          y: 0,
          font,
          text: " ",
          source: read.source,
          shift: SHIFT_BY_ALIGN[column.align],
          width: 0,
        };
  return {
    header: hasHeader
      ? {
          cells: placedColumns.flatMap(({ item: column, slot }) =>
            column.title ? [buildTextCell(column.title, slot, column.align, "small")] : [],
          ),
          rule: lines === "none" ? 0 : findRuleOffset(headerPitch, "small"),
        }
      : null,
    bands: rows.map((row, rowIndex) => ({
      cells: row
        .flatMap((read, columnIndex) => {
          const placed = placedColumns[columnIndex];
          return placed === undefined ? [] : [buildCell(read, placed)];
        })
        .filter((cell) => cell.kind !== "text" || cell.text.trim() !== ""),
      rule: areRowsRuled(lines) && rowIndex < rows.length - 1 ? findRuleOffset(pitch, font) : 0,
    })),
    top,
    bodyY,
    pitch,
    visible,
    ...buildColumnRules(layout, fit, placedColumns, reportProblem),
  };
}

export function readTable(item: TableFile, where: Path, context: PanelContext): Panel | null {
  const { reportProblem } = context;
  const { lines, gap } = item;
  const padding = item.padding ?? DEFAULT_PADDING;
  const columns = item.columns.map((given, columnIndex) =>
    readTableColumn(given, columnIndex, where, context),
  );
  const hasHeader = readHasHeader(item, columns, where, reportProblem);
  const rows = readTableRows(item, where, columns, context);

  const top = measureListTop({ ...context.style });
  const headerPitch = hasHeader ? FONT_CELL.small.row + (lines === "none" ? 0 : 1) : 0;
  const layout: TableLayout = {
    where,
    fontPath: item.font === undefined ? where : [...where, "font"],
    lines,
    gap,
    padding,
    hasHeader,
    columns,
    rows,
    top,
    headerPitch,
    bodyY: top + headerPitch,
  };
  const fit = chooseRowFit(layout, item.font ?? context.style.text, item.font);
  if (fit.visible === 0) {
    reportProblem(
      layout.fontPath,
      `No row fits under the ${hasHeader ? "header" : "title"} in the ${fit.font} font. Use a smaller ${mention("font")}${hasHeader ? `, or take out the ${mention("header")}` : ""}.`,
    );
    return null;
  }
  const placedColumns = placeTableColumns(layout, fit, reportProblem);
  if (placedColumns === null) return null;
  return buildTablePanel(layout, fit, placedColumns, reportProblem);
}

interface TileGrid {
  rows: DashboardTile[][];
  across: number;
  inset: number;
  padding: number;
  gap: number;
}

interface PlacedTile {
  tile: DashboardTile;
  slot: Slot;
  inner: Slot;
}

function readDashboardTile(
  tile: TileFile,
  tileIndex: number,
  across: number,
  where: Path,
  context: PanelContext,
): DashboardTile | null {
  const { reportProblem } = context;
  const at = [...where, "tiles", tileIndex];
  const label = context.say(tile.label);
  context.checkText(label, [...at, "label"]);
  if ((tile.setting === undefined) === (tile.value === undefined)) {
    reportProblem(
      at,
      `A tile shows one thing. Give it a ${mention("setting")} or a ${mention("value")}, not both.`,
    );
    return null;
  }
  if (tile.span > across)
    reportProblem(
      [...at, "span"],
      `The dashboard has ${across} columns, and this tile spans ${tile.span}. Use a number from 1 to ${across}.`,
    );
  const value = readValue(tile, label, at, context);
  if (!value) return null;
  return { label, value, span: Math.min(tile.span, across), where: at };
}

function readDashboardTiles(
  item: DashboardFile,
  across: number,
  where: Path,
  context: PanelContext,
): DashboardTile[] | null {
  const tiles = item.tiles.map((tile, tileIndex) =>
    readDashboardTile(tile, tileIndex, across, where, context),
  );
  const readTiles = tiles.filter((tile) => tile !== null);
  return readTiles.length === tiles.length ? readTiles : null;
}

function groupTilesIntoRows(tiles: DashboardTile[], across: number): DashboardTile[][] {
  const rows: DashboardTile[][] = [];
  let currentRow: DashboardTile[] | null = null;
  let used = across;
  for (const tile of tiles) {
    if (currentRow === null || used + tile.span > across) {
      currentRow = [];
      rows.push(currentRow);
      used = 0;
    }
    currentRow.push(tile);
    used += tile.span;
  }
  return rows;
}

function placeTiles(grid: TileGrid, right: number): PlacedTile[][] | null {
  const { rows, across, inset, padding, gap } = grid;
  const columns = place(buildFillColumns(across), padding, right, gap);
  if (typeof columns === "string") return null;
  return rows.map((row) => {
    let column = 0;
    return row.map((tile) => {
      const first = columns[column];
      const last = columns[column + tile.span - 1];
      column += tile.span;
      if (first === undefined || last === undefined)
        throw new Error(`A tile spans past column ${across}`);
      const slot = { x: first.x, width: last.x + last.width - first.x };
      return { tile, slot, inner: { x: slot.x + inset, width: slot.width - 2 * inset } };
    });
  });
}

function chooseTileFont(
  placed: PlacedTile[][],
  wanted: TextSize | "auto",
  top: number,
  measureHeight: (font: TextSize) => number,
): TextSize {
  const candidates = wanted === "auto" ? AUTO_FONTS : [wanted];
  for (const font of candidates) {
    const isRoomy = placed.every((row) =>
      row.every(
        ({ tile, inner }) =>
          measureValueInkWidth(tile.value, font) <= inner.width &&
          measureTextInk(tile.label, "small").width <= inner.width,
      ),
    );
    if (isRoomy && top + measureHeight(font) <= OLED_HEIGHT) return font;
  }
  return wanted === "auto" ? "small" : wanted;
}

function countVisibleTiles(top: number, pitch: number, height: number): number {
  let visible = 0;
  while (top + visible * pitch + height <= OLED_HEIGHT) visible++;
  return visible;
}

function reportTileProblems(
  placed: PlacedTile[][],
  font: TextSize,
  reportProblem: PanelContext["reportProblem"],
): void {
  for (const row of placed) {
    for (const { tile, inner } of row) {
      const labelInk = measureTextInk(tile.label, "small").width;
      if (labelInk > inner.width)
        reportProblem(
          [...tile.where, "label"],
          `"${tile.label}" takes ${labelInk} pixels, and the tile has ${inner.width}. Shorten it.`,
        );
      if (measureValueInkWidth(tile.value, font) > inner.width)
        reportProblem(
          tile.where,
          `The value takes ${measureValueInkWidth(tile.value, font)} pixels in the ${font} font, and the tile has ${inner.width}. Use a smaller ${mention("font")} or fewer ${mention("columns")}.`,
        );
    }
  }
}

interface TileBuild {
  font: TextSize;
  align: Align;
  hasFrame: boolean;
  inset: number;
  valueY: number;
  tileHeight: number;
}

function buildTileCells({ tile, slot, inner }: PlacedTile, build: TileBuild): PanelCell[] {
  const { font, align, hasFrame, inset, valueY, tileHeight } = build;
  return [
    buildTextCell(tile.label, inner, align, "small", inset),
    {
      kind: "value",
      x: findValueCellAnchor(inner, align, font, tile.value),
      y: valueY,
      font,
      text: " ",
      source: tile.value.source,
      shift: SHIFT_BY_ALIGN[align],
      width: 0,
    },
    ...(hasFrame
      ? [
          {
            kind: "frame" as const,
            x: slot.x,
            y: 0,
            font: "small" as const,
            text: " ",
            source: null,
            shift: tileHeight,
            width: slot.width,
          },
        ]
      : []),
  ];
}

interface TileChoice {
  font: TextSize;
  placed: NonNullable<ReturnType<typeof placeTiles>>;
}

interface TilePlacementSearch {
  readonly choose: (right: number) => TileChoice | null;
  readonly findPitch: (font: TextSize) => number;
  readonly measureHeight: (font: TextSize) => number;
  readonly grid: TileGrid;
  readonly top: number;
  readonly right: number;
}

function chooseTilePlacement(search: TilePlacementSearch): TileChoice | null {
  const { choose, findPitch, measureHeight, grid, top, right } = search;
  const chosen = choose(right);
  if (!chosen) return chosen;
  const visible = countVisibleTiles(top, findPitch(chosen.font), measureHeight(chosen.font));
  return grid.rows.length > visible ? choose(right - SCROLLBAR_ROOM) : chosen;
}

export function readDashboard(
  item: DashboardFile,
  where: Path,
  context: PanelContext,
): Panel | null {
  const { reportProblem } = context;
  const { columns: across, gap, align } = item;
  const padding = item.padding ?? DEFAULT_PADDING;
  const hasFrame = item.frame;
  const wanted = item.font;
  const readTiles = readDashboardTiles(item, across, where, context);
  if (readTiles === null) return null;

  const inset = hasFrame ? TILE_INSET : 0;
  const top = measureListTop({ ...context.style });
  const grid: TileGrid = {
    rows: groupTilesIntoRows(readTiles, across),
    across,
    inset,
    padding,
    gap,
  };
  const hasAnyBar = readTiles.some((tile) => tile.value.isBar);
  const hasAnyText = readTiles.some((tile) => !tile.value.isBar);
  const findValueTop = (font: TextSize) =>
    Math.min(hasAnyText ? INK[font].top : UNBOUNDED_TOP, hasAnyBar ? BAR_TOP : UNBOUNDED_TOP);
  const findValueBottom = (font: TextSize) =>
    Math.max(
      hasAnyText ? INK[font].bottom : 0,
      hasAnyBar ? FONT_CELL[font].height - BAR_BOTTOM_TRIM : 0,
    );
  const measureHeight = (font: TextSize) =>
    2 * inset + TILE_LABEL_HEIGHT + (findValueBottom(font) - findValueTop(font) + 1);
  const findPitch = (font: TextSize) => measureHeight(font) + Math.max(gap, MINIMUM_TILE_PITCH_GAP);
  const choose = (right: number) => {
    const placed = placeTiles(grid, right);
    return placed ? { font: chooseTileFont(placed, wanted, top, measureHeight), placed } : null;
  };
  const chosen = chooseTilePlacement({
    choose,
    findPitch,
    measureHeight,
    grid,
    top,
    right: LAST_COLUMN - padding,
  });
  if (!chosen) {
    reportProblem(
      [...where, "columns"],
      `${across} columns don't fit across the screen with a gap of ${gap} and padding of ${padding}. Use fewer columns, or a smaller ${mention("gap")} or ${mention("padding")}.`,
    );
    return null;
  }
  const { font, placed } = chosen;
  reportTileProblems(placed, font, reportProblem);
  const tileHeight = measureHeight(font);
  const pitch = findPitch(font);
  const visible = countVisibleTiles(top, pitch, tileHeight);
  if (visible === 0) {
    reportProblem(
      wanted === AUTOMATIC_FONT ? where : [...where, "font"],
      `A tile is ${tileHeight} pixels tall in the ${font} font, and only ${OLED_HEIGHT - top} are free. Use a smaller ${mention("font")}.`,
    );
    return null;
  }
  const build: TileBuild = {
    font,
    align,
    hasFrame,
    inset,
    valueY: inset + TILE_LABEL_HEIGHT - findValueTop(font),
    tileHeight,
  };
  return {
    header: null,
    bands: placed.map((row) => ({
      rule: 0,
      cells: row.flatMap((placedTile) => buildTileCells(placedTile, build)),
    })),
    top,
    bodyY: top,
    pitch,
    visible,
    columnRules: [],
    ruleTop: 0,
    ruleBottom: 0,
  };
}

export function readTextColumns(
  body: string,
  item: {
    columns?: number | undefined;
    gap?: number | undefined;
    align?: Align | undefined;
    roll?: boolean | number | undefined;
  },
  where: Path,
  reportProblem: (where: Path, message: string) => void,
): {
  lines: string[];
  lineKinds: { kind: "plain"; value: number; box: number }[];
  lineX: number[];
  columns: number;
  isRolling: boolean;
  rollMilliseconds: number;
} {
  const bodyPath = [...where, "body"];
  const across = item.columns ?? DEFAULT_TEXT_COLUMNS;
  const gap = item.gap ?? DEFAULT_TEXT_COLUMNS_GAP;
  const align = item.align ?? "left";
  const rollMilliseconds = readRoll(item.roll);
  const cells = body.split("\n").map((line) => line.trim());
  if (cells.some((cell) => /^(# |\* |\|)/.test(cell) || /=>/.test(cell)))
    reportProblem(
      bodyPath,
      `Text in columns is plain lines, so headings ("# "), lit lines ("* "), rows ("=>") and boxes ("|") don't work. Take them out, or take out ${mention("columns")}.`,
    );
  const rows = Math.ceil(cells.length / across);
  const right = rows > TEXT_LINES ? TEXT_COLUMNS_SCROLLING_RIGHT : TEXT_COLUMNS_RIGHT;
  const slots = place(buildFillColumns(across), TEXT_COLUMNS_LEFT, right, gap);
  const lines: string[] = [];
  const lineX: number[] = [];
  for (let cellIndex = 0; cellIndex < rows * across; cellIndex++) {
    const text = cells[cellIndex] ?? "";
    const slot =
      (typeof slots === "string" ? undefined : slots[cellIndex % across]) ?? FALLBACK_TEXT_SLOT;
    const room = Math.floor(
      (slot.width + INK.small.left + INK.small.right) / FONT_CELL.small.width,
    );
    if (text.length > room) reportProblem(bodyPath, describeTooLong(text, room, " in a column"));
    lines.push(text);
    lineX.push(
      findPrintX(alignIn(slot, measureTextInk(text, "small").width, align), text, "small"),
    );
  }
  return {
    lines,
    lineKinds: lines.map(() => ({ kind: "plain", value: 0, box: 0 })),
    lineX,
    columns: across,
    isRolling: rollMilliseconds > 0,
    rollMilliseconds,
  };
}
