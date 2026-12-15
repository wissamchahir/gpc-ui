import type { LibraryPart } from "../library/part.ts";
import { isStatusOn, isStatusShowingInput } from "../status/visibility.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildStringArray } from "../declarations/arrays.ts";

export const inputPart: LibraryPart = {
  name: "input",
  file: "input/library",
  isUsed: isStatusOn,
  buildHeader: (menu) => [
    `define HAS_STATUS = ${encodeFlag(isStatusOn(menu))};`,
    `define STATUS_INPUT = ${encodeFlag(isStatusShowingInput(menu))};`,
    buildStringArray("TRIGGER_NAME", ["L2", "R2"]),
    'const string TEXT_MINUS = "-";',
  ],
  placeholders: [{ kind: "define", name: "HAS_STATUS" }],
};
