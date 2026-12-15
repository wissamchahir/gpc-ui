import type { LibraryPart } from "../library/part.ts";
import { fillGapsWithShared } from "../declarations/fill/gaps.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { collectIconRecords } from "../picture/icon-records.ts";
import { buildByteArray } from "../declarations/arrays.ts";

export const gridPart: LibraryPart = {
  name: "grid",
  file: "grid/library",
  screenKind: "grid",
  isUsed: (menu) => listScreensOfKind(menu, "grid").length > 0,
  buildHeader: (menu) => {
    const { indexes, records: icons } = collectIconRecords(menu);
    return [
      `define GRID_ICON_WIDTH = ${Math.max(...icons.map((icon) => icon.width))};`,
      `define GRID_ICON_HEIGHT = ${Math.max(...icons.map((icon) => icon.height))};`,
      buildByteArray("ITEMS_ICON", fillGapsWithShared(indexes)),
      buildByteArray(
        "GRID_WIDTH",
        icons.map((icon) => icon.width),
      ),
      buildByteArray(
        "GRID_HEIGHT",
        icons.map((icon) => icon.height),
      ),
      `const image GRID_IMAGE[] = {${icons.map((icon) => icon.record).join(", ")}};`,
    ];
  },
  placeholders: [],
};
