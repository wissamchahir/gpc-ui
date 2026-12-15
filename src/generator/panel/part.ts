import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import type { PanelCell } from "./cell.ts";
import { readPanelData } from "./data.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildByteArray, buildLengthArray, buildStringArray } from "../declarations/arrays.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { DASHBOARD_SCREEN_KIND, TABLE_SCREEN_KIND } from "../screens/kinds.ts";

const LIVE_CELL = { NONE: 0, READING: 1, BAR: 2, SWITCH: 3 } as const;

function findLiveCell({ reading }: PanelCell) {
  if (!reading) return LIVE_CELL.NONE;
  if (reading.bar) return LIVE_CELL.BAR;
  if (reading.onOff) return LIVE_CELL.SWITCH;
  return LIVE_CELL.READING;
}

export const panelPart: LibraryPart = {
  name: "panel",
  file: "panel/library",
  isUsed: (menu) =>
    listScreensOfKind(menu, TABLE_SCREEN_KIND).length +
      listScreensOfKind(menu, DASHBOARD_SCREEN_KIND).length >
    0,
  buildHeader: (menu) => {
    const data = readPanelData(menu);
    const reads = data.cells.flatMap(({ reading }, index) => {
      if (!reading) return [];
      const value = reading.bar
        ? `(clamp(${reading.value}, ${reading.bar[0]}, ${reading.bar[1]}) - (${reading.bar[0]})) * 100 / ${reading.bar[1] - reading.bar[0]}`
        : reading.value;
      return [{ index, value }];
    });
    const fallback = reads.pop()?.value ?? "0";
    const defaultUnit = data.cells.find(({ reading }) => reading?.unit)?.reading?.unit ?? "";
    const units = data.cells.map(({ reading }) =>
      !reading || reading.bar || reading.onOff ? defaultUnit : (reading.unit ?? ""),
    );
    return [
      buildByteArray("SCREENS_TABLE_FIRST", data.first),
      `define HAS_PANEL_BAR = ${encodeFlag(data.cells.some(({ reading }) => reading?.bar))};`,
      `define HAS_PANEL_SWITCH = ${encodeFlag(data.cells.some(({ reading }) => reading?.onOff))};`,
      ...Object.entries(LIVE_CELL).map(([name, value]) => `define CELL_LIVE_${name} = ${value};`),
      buildByteArray("CELL_LIVE", data.cells.map(findLiveCell)),
      `define IS_UNIT_SHARED = ${encodeFlag(new Set(units).size === 1)};`,
      buildLengthArray("CELL_UNIT_LENGTH", units),
      buildStringArray("CELL_UNIT", units),
      `function panel_read(cell) { return ${reads.map(({ index, value }) => `cell == ${index} ? ${value} : `).join("")}${fallback}; }`,
      ...buildTextArrays(
        "CELL_TEXT",
        "CELL_LENGTH",
        data.cells.map((cell) => cell.text),
      ),
      buildByteArray(
        "CELL_ITEM",
        data.cells.map((cell) => cell.item),
      ),
    ];
  },
  placeholders: [],
};
