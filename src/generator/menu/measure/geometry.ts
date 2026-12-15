import type { ValueWords } from "../../words/read.ts";
import type { ListStyle } from "../schema/style.ts";
import type { ToastLook } from "../../toast/schema.ts";
import { PROFILE_NAME_CHARACTERS, WELCOME_LINES } from "../limits.ts";
import { FONTS } from "../../../simulator/display/font.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../../simulator/display/oled.ts";
import type { Icon, Info, HighlightLook, Row, Screen, Setting, TextSize } from "../model.ts";

export interface FontCell {
  readonly width: number;
  readonly height: number;
  readonly row: number;
  readonly constant: string;
}

export const FONT_CELL: Readonly<Record<TextSize, FontCell>> = {
  small: { ...FONTS[0], row: 12, constant: "OLED_FONT_SMALL" },
  medium: { ...FONTS[1], row: 21, constant: "OLED_FONT_MEDIUM" },
  large: { ...FONTS[2], row: 29, constant: "OLED_FONT_LARGE" },
};

export function measureToastRoom(look: ToastLook, hasFrame: boolean): number {
  if (look === "center") return 102;
  if (look === "full" && hasFrame) return 118;
  return 120;
}

export const countCharactersThatFit = (font: TextSize): number =>
  Math.floor(OLED_WIDTH / FONT_CELL[font].width);
const measureWelcomeBar = (titleFont: TextSize): number =>
  titleFont === "small" ? 11 : FONT_CELL[titleFont].height + 2;
const measureWelcomeFirstLine = (titleFont: TextSize, font: TextSize): number =>
  titleFont === "small" ? (font === "large" ? 20 : 14) : measureWelcomeBar(titleFont) + 3;
export const countWelcomeLines = (titleFont: TextSize, font: TextSize): number =>
  titleFont === "small"
    ? WELCOME_LINES[font]
    : Math.max(
        0,
        Math.floor((53 - measureWelcomeFirstLine(titleFont, font)) / (FONT_CELL[font].height + 1)),
      );

export function measureRowHeight(style: ListStyle): number {
  return FONT_CELL[style.text].row + (style.values === "boxed" && style.text === "small" ? 1 : 0);
}

export function measureListTop(style: ListStyle): number {
  return style.title ? 15 : 2;
}

export function countRowsThatFit(hasHints: boolean, screen: Screen, style: ListStyle): number {
  if (screen.kind === "grid") return 255;
  const bottom =
    hasHints || screen.rows.some((row) => row.help !== null || row.why !== null) ? 52 : OLED_HEIGHT;
  return Math.max(1, Math.floor((bottom - measureListTop(style) + 2) / measureRowHeight(style)));
}

export function measureLabelOffset(look: HighlightLook, text: TextSize): number {
  return (look === "arrow" ? FONT_CELL[text].width + 3 : 3) - (text === "large" ? 1 : 0);
}

export function measureListRight(style: ListStyle, hasScrollbar: boolean): number {
  const bearing = style.text === "medium" ? 1 : 0;
  if (!hasScrollbar || style.scrollbar === "none") return 125 + bearing;
  return (style.scrollbar === "arrows" ? 119 : 121) + bearing;
}

export function measureNumberWidth(rowCount: number): number {
  return String(rowCount).length + 2;
}

export function measureGridCell(icons: Icon[]): { width: number; height: number } {
  return {
    width: Math.max(...icons.map((icon) => icon.rows[0].length)) + 6,
    height: Math.max(...icons.map((icon) => icon.rows.length)) + 4,
  };
}
export const GRID_ROOM = 120;
export const MAXIMUM_GRID_COLUMNS = 8;
export function measureGridSpan(columns: number, cellWidth: number, gap: number): number {
  return (columns - 1) * (cellWidth + gap) + cellWidth - 2;
}
export const GRID_SCROLL_ROOM = 115;
export function countGridColumns(cellWidth: number, gap: number, room = GRID_ROOM): number {
  let columns = 1;
  while (columns < MAXIMUM_GRID_COLUMNS && measureGridSpan(columns + 1, cellWidth, gap) <= room)
    columns++;
  return columns;
}
export function countGridVisibleRows(cellHeight: number): number {
  return Math.max(1, Math.floor(52 / cellHeight));
}

export function formatNumber(value: number, decimals: number): string {
  if (decimals === 0) return String(value);
  const digits = String(Math.abs(value)).padStart(decimals + 1, "0");
  return `${value < 0 ? "-" : ""}${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

function measureValuePixels(
  setting: Setting,
  cellWidth: number,
  isOnList: boolean,
  words: ValueWords,
): number {
  if (isOnList && setting.hasSegments) return measureSegmentsWidth(setting, cellWidth) - 3;
  switch (setting.style) {
    case "bar":
      return cellWidth === 7 ? 31 : cellWidth === 11 ? 41 : 51;
    case "switch":
      return words.switchCharacters * cellWidth;
    case "choice":
      return Math.max(...setting.options.map((option) => option.length)) * cellWidth;
    case "several":
      return (String(setting.options.length).length + 1 + words.pickedCharacters) * cellWidth;
    case "range":
      return (
        (formatNumber(setting.minimum, setting.decimals).length +
          1 +
          formatNumber(setting.maximum, setting.decimals).length +
          setting.unit.length) *
        cellWidth
      );
    case "profile":
      return PROFILE_NAME_CHARACTERS * cellWidth;
    case "number":
      return (
        (Math.max(
          formatNumber(setting.minimum, setting.decimals).length,
          formatNumber(setting.maximum, setting.decimals).length,
        ) +
          setting.unit.length) *
        cellWidth
      );
    default: {
      const unhandledStyle: never = setting.style;
      return unhandledStyle;
    }
  }
}

function measureSegmentPixels(setting: Setting, cellWidth: number): number {
  return Math.max(...setting.options.map((option) => option.length)) * cellWidth + 4;
}

export function measureSegmentsWidth(setting: Setting, cellWidth: number): number {
  return setting.options.length * (measureSegmentPixels(setting, cellWidth) - 1) + 1;
}

const PICK_VALUE_CHARACTERS = 3;
export const MAXIMUM_LABEL_CHARACTERS = 40;

function measureRowValueWidth(
  row: Row,
  rowSetting: Setting | undefined,
  infoSetting: Setting | undefined,
  { cellWidth, words }: { cellWidth: number; words: ValueWords },
): number {
  if (row.kind === "open") return cellWidth;
  if (rowSetting) return measureValuePixels(rowSetting, cellWidth, true, words);
  if (infoSetting) return measureValuePixels(infoSetting, cellWidth, false, words);
  if (row.kind === "profile") return PROFILE_NAME_CHARACTERS * cellWidth;
  if (row.kind === "choose") return cellWidth;
  if (row.kind === "pick") return PICK_VALUE_CHARACTERS * cellWidth;
  return 0;
}

export function measureLabelRoom(
  row: Row,
  room: number,
  style: ListStyle,
  settings: Setting[],
  infos: Info[],
  words: ValueWords,
): number {
  const cellWidth = FONT_CELL[style.text].width;
  const convertToSetting = (info: Info): Setting => ({
    id: info.variable,
    name: "",
    label: info.label,
    style: info.style,
    minimum: info.minimum,
    maximum: info.maximum,
    initial: 0,
    step: 1,
    isStepGiven: false,
    options: [],
    decimals: 0,
    unit: info.unit,
    pick: -1,
    gap: 0,
    isHidden: false,
    hasSegments: false,
    shouldWrap: false,
  });
  const rowSetting = row.kind === "setting" ? settings[row.argument] : undefined;
  const rowInfo = row.kind === "info" ? infos[row.argument] : undefined;
  const isSeveral = rowSetting?.style === "several";
  const valueWidth = measureRowValueWidth(row, rowSetting, rowInfo && convertToSetting(rowInfo), {
    cellWidth,
    words,
  });
  const boxedPadding =
    style.values === "boxed" &&
    (row.kind === "setting" || row.kind === "info" || row.kind === "profile")
      ? 6
      : 0;
  const gap = valueWidth === 0 ? 0 : isSeveral ? 3 : 5;
  return Math.floor((room - valueWidth - gap - boxedPadding) / cellWidth);
}
