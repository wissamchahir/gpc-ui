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
import { checkText, describeTooLong, measureOverflow } from "./text.ts";
import { checkTextLength } from "../validation/text-length.ts";
import { mention } from "../mention.ts";
import type { Path, Problem } from "../problem.ts";
import { OLED_WIDTH } from "../../../simulator/display/oled.ts";

const HEADING_ROOM = 120;
const SYMBOLLESS_ROW_KINDS: readonly Row["kind"][] = ["header", "fold", "space", "hold"];
const MAXIMUM_SCREENS = 255;
const MAXIMUM_ROWS = 255;
const MAXIMUM_TAB_PAGES = 127;
const MAXIMUM_INFO_ROWS = 60;
const ROOT_PATH: Path = ["menu"];
const SMALLEST_TEXT = "small";
const MESSAGE_LABEL_CHARACTERS = Math.floor((OLED_WIDTH - 4) / FONT_CELL.small.width);

const suggestSmallerText = (text: string, separator: string): string =>
  text === SMALLEST_TEXT ? "" : `${separator}use a smaller ${mention("text")}`;

const describeTooLongInFont = (label: string, limit: number, font: string, place = ""): string =>
  `"${label}" is ${label.length} characters, and only ${limit} fit${place}. Shorten it${suggestSmallerText(font, ", or ")}.`;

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
          row.source,
          "A hold row can't sit in a list with icons. Take out the icons or move the row.",
        );
      else if (row.symbol < 0 && hasSymbol(reader, row) && style.iconSpace === "aligned")
        row.symbol = -2;
    }
  }
}

function checkGridLabels(reader: ResolvedReader, screen: Screen): void {
  const { reportProblem } = reader;
  for (const row of screen.rows) {
    checkTextLength(row.label, row.source, LINE_CHARACTERS, reportProblem, " under the icons");
    checkText(row.label, row.source, reportProblem);
  }
  if (!screen.rows.some((row) => row.when === NO_CONDITION))
    reportProblem(screen.path, "This grid has no item that is always shown. Add one.");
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
      screen.path,
      `${columns} cells of ${gridCell.width} pixels with a gap of ${layout.gap} take ${span} pixels, and only ${layout.room} fit${isScrolling ? " beside the scroll arrows" : ""}. Use fewer ${mention("columns")} or a smaller ${mention("gap")}.`,
    );
  layout.columns = columns;
  screen.grid = layout;
}

function checkGrid(reader: ResolvedReader, screen: Screen): void {
  checkGridLabels(reader, screen);
  if (reader.content.icons.length > 0) checkGridLayout(reader, screen);
}

function checkHeadingRow({ reader }: ListContext, row: Row): void {
  const {
    reportProblem,
    cell,
    style: { text },
  } = reader;
  const room = Math.floor(HEADING_ROOM / cell.width);
  if (row.label.length > room)
    reportProblem(
      row.source,
      describeTooLongInFont(row.label, room, text),
      measureOverflow(row.label, room),
    );
}

function checkFoldRow({ reader }: ListContext, row: Row): void {
  const {
    reportProblem,
    cell,
    style: { text },
  } = reader;
  const room = Math.floor((HEADING_ROOM - FOLD_MARK) / cell.width);
  if (row.label.length > room)
    reportProblem(
      row.source,
      describeTooLongInFont(row.label, room, text, " beside its mark"),
      measureOverflow(row.label, room),
    );
}

function checkBigRow(context: ListContext, row: Row, big: BigInfo): void {
  const { reader, screen, listRight, markerWidth } = context;
  const { reportProblem, hasHints, style } = reader;
  const visibleRows = countRowsThatFit(hasHints, screen, style);
  checkText(row.label, row.source, reportProblem);
  const bigLabelCharacters = Math.floor((listRight - markerWidth) / FONT_CELL.small.width);
  checkTextLength(row.label, row.source, bigLabelCharacters, reportProblem, " above a big value");
  if (big.span > visibleRows)
    reportProblem(
      row.source,
      `A big row takes ${big.span} lines, and this screen shows ${visibleRows}. Use a smaller ${mention("text")}, or take out the ${mention("help")} and ${mention("hints")}.`,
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

function reportSegmentsTooWide(reader: ResolvedReader, row: Row, segmented: Setting): void {
  const { reportProblem, style, cell } = reader;
  const widest = segmented.options.reduce((longest, candidate) =>
    candidate.length > longest.length ? candidate : longest,
  );
  reportProblem(
    row.source,
    `${segmented.options.length} segments of ${widest.length} letters take ${measureSegmentsWidth(segmented, cell.width)} pixels, and the label has no room beside them. Shorten "${widest}"${suggestSmallerText(style.text, " or ")}.`,
  );
}

function checkLabelRoom(context: ListContext, row: Row): void {
  const { reader } = context;
  const { reportProblem, style } = reader;
  const room = measureRowRoom(context, row);
  const segmented = findSegmentedSetting(reader, row);
  if (segmented && room < 1) reportSegmentsTooWide(reader, row, segmented);
  else if (room < 1)
    reportProblem(
      row.source,
      `The value takes up the whole row. Use a shorter value${suggestSmallerText(style.text, ", or ")}.`,
    );
  else if (style.labels === "fit" && row.label.length > room)
    reportProblem(
      row.source,
      `"${row.label}" is ${row.label.length} characters, and only ${room} fit with its value. Shorten the label or its longest value${suggestSmallerText(style.text, ", or ")}.`,
      measureOverflow(row.label, room),
    );
}

function checkPlainRow(context: ListContext, row: Row): void {
  const { reportProblem } = context.reader;
  checkText(row.label, row.source, reportProblem);
  checkTextLength(row.label, row.source, MAXIMUM_LABEL_CHARACTERS, reportProblem);
  checkLabelRoom(context, row);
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
      screen.path,
      "Every row on this screen is a header or sometimes hidden, so the cursor has nowhere to go. Add a row that is always shown.",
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
  const rowCount = screens.reduce((total, screen) => total + screen.rows.length, 0);
  if (screens.length > MAXIMUM_SCREENS)
    reportProblem(
      ROOT_PATH,
      `The menu has ${screens.length} screens, and only ${MAXIMUM_SCREENS} fit. Take some out.`,
    );
  if (rowCount > MAXIMUM_ROWS)
    reportProblem(
      ROOT_PATH,
      `The menu has ${rowCount} rows, and only ${MAXIMUM_ROWS} fit. Take some out.`,
    );
  if (pages.length > MAXIMUM_TAB_PAGES)
    reportProblem(
      ROOT_PATH,
      `The menu has ${pages.length} tab pages, and only ${MAXIMUM_TAB_PAGES} fit. Take some out.`,
    );
  if (infos.length > MAXIMUM_INFO_ROWS)
    reportProblem(
      ROOT_PATH,
      `The menu has ${infos.length} info rows, and only ${MAXIMUM_INFO_ROWS} fit. Take some out.`,
    );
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

function findSettingSource(menu: Menu, index: number): Path {
  for (const screen of menu.screens)
    for (const row of screen.rows)
      if (row.kind === "setting" && row.argument === index) return row.source;
  return ROOT_PATH;
}

export function checkMessageLabels(menu: Menu, slots?: Map<number, number>): void {
  const { code, settings } = menu;
  const problems: Problem[] = [];
  const toastedSettings = findToastedSettings(code, settings, slots);
  for (const [index, setting] of settings.entries()) {
    if (setting.isHidden || !toastedSettings.has(index)) continue;
    if (setting.label.length > MESSAGE_LABEL_CHARACTERS)
      problems.push({
        path: findSettingSource(menu, index),
        message: describeTooLong(setting.label, MESSAGE_LABEL_CHARACTERS, " in a quick message"),
        overflow: measureOverflow(setting.label, MESSAGE_LABEL_CHARACTERS),
      });
  }
  if (problems.length > 0) throw new MenuError(problems);
}
