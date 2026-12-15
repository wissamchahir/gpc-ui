import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { readPanelData } from "../panel/data.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { DEFAULT_CELL_SPAN } from "../measure/cell-span.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { DASHBOARD_SCREEN_KIND } from "../screens/kinds.ts";

export const dashboardPart: LibraryPart = {
  name: "dashboard",
  file: "dashboard/library",
  screenKind: DASHBOARD_SCREEN_KIND,
  isUsed: (menu) => listScreensOfKind(menu, DASHBOARD_SCREEN_KIND).length > 0,
  buildHeader: (menu) => {
    const data = readPanelData(menu);
    return [
      `define HAS_SPANS = ${encodeFlag(data.cells.some((cell) => (cell.span ?? DEFAULT_CELL_SPAN) > 1))};`,
      buildByteArray("SCREENS_TILE_SLOTS", data.slots),
      buildByteArray(
        "CELL_POSITION",
        data.cells.map((cell) => cell.position ?? 0),
      ),
      buildByteArray(
        "CELL_SPAN",
        data.cells.map((cell) => cell.span ?? DEFAULT_CELL_SPAN),
      ),
    ];
  },
  placeholders: [],
};
