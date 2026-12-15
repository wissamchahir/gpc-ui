import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { readPanelData } from "../panel/data.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { TABLE_SCREEN_KIND } from "../screens/kinds.ts";

export const tablePart: LibraryPart = {
  name: "table",
  file: "table/library",
  screenKind: TABLE_SCREEN_KIND,
  isUsed: (menu) => listScreensOfKind(menu, TABLE_SCREEN_KIND).length > 0,
  buildHeader: (menu) => {
    const data = readPanelData(menu);
    const tables = listScreensOfKind(menu, TABLE_SCREEN_KIND);
    const widths = new Set(data.across.filter(Boolean));
    const singleRowColumns =
      widths.size === 1 && tables.every((screen) => screen.count === 1) ? Math.max(...widths) : 0;
    return [
      `define SINGLE_ROW_COLUMNS = ${singleRowColumns};`,
      buildByteArray("SCREENS_TABLE_COLUMN", data.column),
      buildByteArray(
        "CELL_COLUMN",
        data.cells.map((cell) => cell.column ?? 0),
      ),
      buildByteArray("SCREENS_TABLE_COLUMNS", data.across),
      buildByteArray("SCREENS_TABLE_CHARACTERS", data.characters),
      ...buildTextArrays(
        "COLUMN_TITLE",
        "COLUMN_TITLE_LENGTH",
        data.columns.map((entry) => entry.title),
      ),
      buildByteArray(
        "COLUMN_CHARACTERS",
        data.columns.map((entry) => entry.characters),
      ),
      buildByteArray(
        "COLUMN_BEFORE",
        data.columns.map((entry) => entry.before),
      ),
      buildByteArray(
        "COLUMN_ALIGN",
        data.columns.map((entry) => entry.align),
      ),
    ];
  },
  placeholders: [],
};
