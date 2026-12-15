import { buildNumberArray } from "../declarations/arrays.ts";
import type { LibraryPart } from "../library/part.ts";
import { SPINNER_LOOKS } from "./schema.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { buildLookAnchorArrays } from "../declarations/look-anchor-arrays.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

const DEFAULT_LOOK = "dots";

export const spinnerPart: LibraryPart = {
  name: "spinner",
  file: "spinner/library",
  screenKind: "spinner",
  isUsed: (menu) => listScreensOfKind(menu, "spinner").length > 0,
  buildHeader: (menu) => [
    ...buildEnumDefines("SPINNER_LOOK", SPINNER_LOOKS),
    `define IS_SPINNER_LIVE = ${encodeFlag(listScreensOfKind(menu, "spinner").some((screen) => screen.count > 0))};`,
    buildNumberArray("SPINNER_OFFSET_X", [0, 4, 6, 4, 0, -4, -6, -4], "int8"),
    buildNumberArray("SPINNER_OFFSET_Y", [-6, -4, 0, 4, 6, 4, 0, -4], "int8"),
    ...buildLookAnchorArrays(menu, "spinner", SPINNER_LOOKS, DEFAULT_LOOK),
  ],
  placeholders: [],
};
