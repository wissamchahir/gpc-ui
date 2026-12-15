import { buildNumberArray } from "../declarations/arrays.ts";
import type { LibraryPart } from "../library/part.ts";
import { collectIconRecords } from "../picture/icon-records.ts";

export const carouselPart: LibraryPart = {
  name: "carousel",
  file: "carousel/library",
  screenKind: "carousel",
  isUsed: (menu) => menu.screens.some((screen) => screen.kind === "carousel"),
  buildHeader: (menu) => {
    const { indexes, records } = collectIconRecords(menu);
    const iconIndexes = indexes.map((index) => (index === null ? 0 : index + 1));
    return [
      buildNumberArray("ITEMS_CAROUSEL_ICON", iconIndexes, "uint8"),
      buildNumberArray(
        "CAROUSEL_ICON_WIDTH",
        [0, ...records.map((record) => record.width)],
        "uint8",
      ),
      buildNumberArray(
        "CAROUSEL_ICON_HEIGHT",
        [0, ...records.map((record) => record.height)],
        "uint8",
      ),
      `const image CAROUSEL_IMAGE[] = {{ 1, 1, 0x00 }${records.map((record) => `, ${record.record}`).join("")}};`,
    ];
  },
  placeholders: [],
};
