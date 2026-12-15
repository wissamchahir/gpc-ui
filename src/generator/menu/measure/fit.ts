import { NO_CONDITION } from "../row/condition.ts";
import { Diagnostics } from "../../../gpc/diagnostics.ts";
import { lex } from "../../../gpc/lexer/lex.ts";
import { readValueWords } from "../../words/read.ts";
import {
  FONT_CELL,
  GRID_ROOM,
  GRID_SCROLL_ROOM,
  MAXIMUM_LABEL_CHARACTERS,
  measureGridCell,
  MAXIMUM_GRID_COLUMNS,
  countGridColumns,
  measureGridSpan,
  countGridVisibleRows,
  measureLabelRoom,
  measureLabelOffset,
  measureListRight,
  measureNumberWidth,
  countRowsThatFit,
  measureSegmentsWidth,
} from "./geometry.ts";
import { FOLD_MARK, LINE_CHARACTERS } from "../limits.ts";
import { MenuError } from "../error.ts";
import type { BigInfo, Menu, Row, Screen, Setting } from "../model.ts";
import type { ResolvedReader } from "../reader.ts";
import { SYMBOL_WIDTH } from "../row/icons.ts";
import { checkText } from "./text.ts";
import { OLED_WIDTH } from "../../../simulator/display/oled.ts";

const HEADING_ROOM = 120;
const SYMBOLLESS_ROW_KINDS: readonly Row["kind"][] = ["header", "fold", "space", "hold"];
const MAXIMUM_SCREENS = 255;
const MAXIMUM_ROWS = 255;
const MAXIMUM_TAB_PAGES = 127;
const MAXIMUM_INFO_ROWS = 60;
const MESSAGE_LABEL_CHARACTERS = Math.floor((OLED_WIDTH - 4) / FONT_CELL.small.width);

interface ListContext {
  readonly reader: ResolvedReader;
  readonly screen: Screen;
  readonly listRight: number;
  readonly markerWidth: number;
  readonly numberWidth: number;
}

function findBigInfo(reader: ResolvedReader, row: Row): BigInfo | null | undefined {
  return row.kind === "info" ? reader.content.infos[row.argument]?.big : undefined;
}

function hasSymbol(reader: ResolvedReader, row: Row): boolean {
  return !SYMBOLLESS_ROW_KINDS.includes(row.kind) && !findBigInfo(reader, row);
}

function checkSymbolRows(reader: ResolvedReader): void {
  const {
    reportProblem,
    style,
    content: { screens },
  } = reader;
  for (const screen of screens) {
    if (!screen.hasSymbols) continue;
    for (const row of screen.rows) {
      if (row.kind === "hold")
        reportProblem(
          `"${row.label}" on ${screen.title}`,
          "a hold row draws its own label as it fills, so it can not sit in a list with icons",
        );
      else if (row.symbol < 0 && hasSymbol(reader, row) && style.iconSpace === "aligned")
        row.symbol = -2;
    }
  }
}

function checkGridLabels(reader: ResolvedReader, screen: Screen): void {
  const { reportProblem } = reader;
  for (const row of screen.rows) {
    if (row.label.length > LINE_CHARACTERS)
      reportProblem(
        `"${row.label}" on a grid`,
        `the label is ${row.label.length} characters; at most ${LINE_CHARACTERS} fit under the icons`,
      );
    checkText(row.label, `"${row.label}" on a grid`, reportProblem);
  }
  if (!screen.rows.some((row) => row.when === NO_CONDITION))
    reportProblem("a grid", "needs at least one item that is always shown");
}

function checkGridLayout(reader: ResolvedReader, screen: Screen): void {
  const {
    reportProblem,
    content: { icons },
  } = reader;
  const gridCell = measureGridCell(icons);
  const given = screen.grid;
  const layout = given ?? { columns: 0, gap: 0, align: "center" as const, room: GRID_ROOM };
  const countCellRows = (columns: number) =>
    Math.ceil(screen.rows.length / Math.max(1, Math.min(columns, screen.rows.length)));
  const defaultColumns = given
    ? countGridColumns(gridCell.width, layout.gap)
    : Math.min(MAXIMUM_GRID_COLUMNS, Math.floor(OLED_WIDTH / gridCell.width));
  const isScrolling =
    countCellRows(layout.columns === 0 ? defaultColumns : layout.columns) >
    countGridVisibleRows(gridCell.height);
  if (isScrolling) layout.room = GRID_SCROLL_ROOM;
  if (!given && !isScrolling) return;
  const columns =
    layout.columns === 0
      ? countGridColumns(gridCell.width, layout.gap, layout.room)
      : layout.columns;
  const span = measureGridSpan(columns, gridCell.width, layout.gap);
  if (span > layout.room)
    reportProblem(
      `"${screen.title}"`,
      `${columns} cells of ${gridCell.width} pixels with a "gap" of ${layout.gap} take ${span} pixels between their frames, and the screen has ${layout.room} inside its margins${isScrolling ? " and the scroll arrows" : ""}; use fewer "columns" or a smaller "gap"`,
    );
  layout.columns = columns;
  screen.grid = layout;
}

function checkGrid(reader: ResolvedReader, screen: Screen): void {
  checkGridLabels(reader, screen);
  if (reader.content.icons.length > 0) checkGridLayout(reader, screen);
}

function checkHeadingRow({ reader, screen }: ListContext, row: Row): void {
  const {
    reportProblem,
    cell,
    style: { text },
  } = reader;
  if (row.label.length * cell.width > HEADING_ROOM)
    reportProblem(
      `"${row.label}" on ${screen.title}`,
      `the heading is ${row.label.length} characters; at most ${Math.floor(HEADING_ROOM / cell.width)} fit in the ${text} font`,
    );
}

function checkFoldRow({ reader, screen }: ListContext, row: Row): void {
  const {
    reportProblem,
    cell,
    style: { text },
  } = reader;
  if (row.label.length * cell.width + FOLD_MARK > HEADING_ROOM)
    reportProblem(
      `"${row.label}" on ${screen.title}`,
      `the heading is ${row.label.length} characters; at most ${Math.floor((HEADING_ROOM - FOLD_MARK) / cell.width)} fit beside its mark in the ${text} font`,
    );
}

function checkBigRow(context: ListContext, row: Row, big: BigInfo): void {
  const { reader, screen, listRight, markerWidth } = context;
  const { reportProblem, hasHints, style } = reader;
  const where = `"${row.label}" on ${screen.title}`;
  const visibleRows = countRowsThatFit(hasHints, screen, style);
  checkText(row.label, where, reportProblem);
  const bigLabelCharacters = Math.floor((listRight - markerWidth) / FONT_CELL.small.width);
  if (row.label.length > bigLabelCharacters)
    reportProblem(
      where,
      `the label is ${row.label.length} characters; at most ${bigLabelCharacters} fit above a big value`,
    );
  if (big.span > visibleRows)
    reportProblem(
      where,
      `a big row takes ${big.span} places of the list and this screen shows ${visibleRows}; use a smaller "text", or take out the help and hints on this screen`,
    );
}

function measureRowRoom({ reader, listRight, markerWidth, numberWidth }: ListContext, row: Row) {
  const {
    words,
    style,
    cell,
    content: { settings, infos },
  } = reader;
  return (
    measureLabelRoom(row, listRight - markerWidth, style, settings, infos, readValueWords(words)) -
    numberWidth -
    (row.symbol !== -1 ? Math.ceil(SYMBOL_WIDTH / cell.width) : 0)
  );
}

function findSegmentedSetting(reader: ResolvedReader, row: Row): Setting | null {
  const rowSetting = row.kind === "setting" ? reader.content.settings[row.argument] : undefined;
  return rowSetting?.hasSegments ? rowSetting : null;
}

function reportSegmentsTooWide(reader: ResolvedReader, where: string, segmented: Setting): void {
  const { reportProblem, style, cell } = reader;
  const widest = segmented.options.reduce((longest, candidate) =>
    candidate.length > longest.length ? candidate : longest,
  );
  reportProblem(
    where,
    `the option "${widest}" is too wide for its segment: ${segmented.options.length} segments of ${widest.length} letters take ${measureSegmentsWidth(segmented, cell.width)} pixels in the ${style.text} font, and the label has no room beside them; shorten it or use a smaller "text"`,
  );
}

function checkLabelRoom(context: ListContext, row: Row, where: string): void {
  const { reader } = context;
  const { reportProblem, style } = reader;
  const room = measureRowRoom(context, row);
  const segmented = findSegmentedSetting(reader, row);
  if (segmented && room < 1) reportSegmentsTooWide(reader, where, segmented);
  else if (room < 1)
    reportProblem(
      where,
      `its value takes the whole row in the ${style.text} font; use a shorter value or a smaller "text"`,
    );
  else if (style.labels === "fit" && row.label.length > room)
    reportProblem(
      where,
      `the label is ${row.label.length} characters; with its value, at most ${room} fit in the ${style.text} font; shorten the label or its longest value${style.text === "small" ? "" : ', or use a smaller "text"'}`,
    );
}

function checkPlainRow(context: ListContext, row: Row): void {
  const { reportProblem } = context.reader;
  const where = `"${row.label}" on ${context.screen.title}`;
  checkText(row.label, where, reportProblem);
  if (row.label.length > MAXIMUM_LABEL_CHARACTERS)
    reportProblem(
      where,
      `the label is ${row.label.length} characters; at most ${MAXIMUM_LABEL_CHARACTERS}`,
    );
  checkLabelRoom(context, row, where);
}

function checkListRow(context: ListContext, row: Row): void {
  if (row.kind === "space") return;
  if (row.kind === "header") return checkHeadingRow(context, row);
  if (row.kind === "fold") return checkFoldRow(context, row);
  const big = findBigInfo(context.reader, row);
  if (big) return checkBigRow(context, row, big);
  checkPlainRow(context, row);
}

function checkReachableRow(reader: ResolvedReader, screen: Screen): void {
  const hasReachableRow = screen.rows.some(
    (row) => row.kind !== "header" && row.kind !== "space" && row.when === NO_CONDITION,
  );
  if (screen.rows.length > 0 && !hasReachableRow)
    reader.reportProblem(
      `"${screen.title}"`,
      "needs at least one row that is always shown and is not a header, or the cursor would have nowhere to go",
    );
}

function checkList(reader: ResolvedReader, screen: Screen, markerWidth: number): void {
  const { hasHints, style } = reader;
  const context: ListContext = {
    reader,
    screen,
    markerWidth,
    listRight: measureListRight(
      style,
      screen.rows.length > countRowsThatFit(hasHints, screen, style),
    ),
    numberWidth: screen.isNumbered ? measureNumberWidth(screen.rows.length) : 0,
  };
  for (const row of screen.rows) checkListRow(context, row);
  checkReachableRow(reader, screen);
}

function checkScreens(reader: ResolvedReader): void {
  const markerWidth = measureLabelOffset(reader.style.look, reader.style.text);
  for (const screen of reader.content.screens) {
    if (screen.kind === "grid") checkGrid(reader, screen);
    else if (screen.kind === "list") checkList(reader, screen, markerWidth);
  }
}

function checkMenuLimits({
  reportProblem,
  content: { screens, pages, infos },
}: ResolvedReader): void {
  if (screens.length > MAXIMUM_SCREENS) reportProblem("menu", `at most ${MAXIMUM_SCREENS} screens`);
  if (screens.reduce((total, screen) => total + screen.rows.length, 0) > MAXIMUM_ROWS)
    reportProblem("menu", `at most ${MAXIMUM_ROWS} rows in all`);
  if (pages.length > MAXIMUM_TAB_PAGES)
    reportProblem("menu", `at most ${MAXIMUM_TAB_PAGES} tab pages in all`);
  if (infos.length > MAXIMUM_INFO_ROWS)
    reportProblem("menu", `at most ${MAXIMUM_INFO_ROWS} info rows`);
}

export function checkFit(reader: ResolvedReader): void {
  checkSymbolRows(reader);
  checkScreens(reader);
  checkMenuLimits(reader);
}

function findToastedSettings(
  code: string | undefined,
  settings: Menu["settings"],
  slots: Map<number, number> | undefined,
): Set<number> {
  const toastedSettings = new Set<number>();
  const tokens = lex(code ?? "", new Diagnostics());
  for (const [position, token] of tokens.entries()) {
    if (token.text !== "show_value" || tokens[position + 1]?.text !== "(") continue;
    const argument = tokens[position + 2];
    if (argument !== undefined && tokens[position + 3]?.text === ")") {
      if (argument.kind === "number") {
        const target = slots ? slots.get(argument.value) : argument.value;
        if (target !== undefined) toastedSettings.add(target);
        continue;
      }
      const target = settings.findIndex((setting) => setting.name === argument.text);
      if (target >= 0) {
        toastedSettings.add(target);
        continue;
      }
    }
    for (const index of settings.keys()) toastedSettings.add(index);
    break;
  }
  return toastedSettings;
}

export function checkMessageLabels({ code, settings }: Menu, slots?: Map<number, number>): void {
  const problems: string[] = [];
  const toastedSettings = findToastedSettings(code, settings, slots);
  for (const [index, setting] of settings.entries()) {
    if (setting.isHidden || !toastedSettings.has(index)) continue;
    if (setting.label.length > MESSAGE_LABEL_CHARACTERS)
      problems.push(
        `"${setting.label}": the label is ${setting.label.length} characters; a quick message shows it on one line, where at most ${MESSAGE_LABEL_CHARACTERS} fit`,
      );
  }
  if (problems.length > 0) throw new MenuError(problems);
}
