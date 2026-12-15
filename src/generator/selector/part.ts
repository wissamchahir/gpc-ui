import { buildLengthArray, buildStringArray } from "../declarations/arrays.ts";
import type { LibraryPart } from "../library/part.ts";
import { listSwitchWords } from "../switch/words.ts";
import { SELECTOR_ARROW_ROOM } from "../menu/limits.ts";

export const selectorPart: LibraryPart = {
  name: "selector",
  file: "selector/library",
  screenKind: "selector",
  isUsed: (menu) => menu.screens.some((screen) => screen.kind === "selector"),
  buildHeader: (menu) => {
    const switchWords = listSwitchWords(menu);
    return [
      buildStringArray("SELECTOR_SWITCH", switchWords),
      `define SELECTOR_ARROW_ROOM = ${SELECTOR_ARROW_ROOM};`,
      buildLengthArray("SELECTOR_SWITCH_LENGTH", switchWords),
    ];
  },
  placeholders: [],
};
