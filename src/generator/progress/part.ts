import type { LibraryPart } from "../library/part.ts";
import { PROGRESS_LOOKS } from "./schema.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { buildLookAnchorArrays } from "../declarations/look-anchor-arrays.ts";
import { listScreensOfKind } from "../screens/read.ts";

const DEFAULT_LOOK = "bar";

export const progressPart: LibraryPart = {
  name: "progress",
  file: "progress/library",
  screenKind: "progress",
  isUsed: (menu) => listScreensOfKind(menu, "progress").length > 0,
  buildHeader: (menu) => [
    ...buildEnumDefines("PROGRESS_LOOK", PROGRESS_LOOKS),
    ...buildLookAnchorArrays(menu, "progress", PROGRESS_LOOKS, DEFAULT_LOOK),
  ],
  placeholders: [],
};
