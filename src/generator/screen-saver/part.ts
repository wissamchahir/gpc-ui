import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { SCREEN_SAVER_SHOWS } from "./schema.ts";
import type { LibraryPart } from "../library/part.ts";
import { buildTextConstant } from "../declarations/text/constant.ts";

export const screenSaverPart: LibraryPart = {
  name: "screen-saver",
  file: "screen-saver/library",
  isUsed: (menu) => menu.model.screenSaver !== null,
  buildHeader: (menu) => {
    const saver = menu.model.screenSaver;
    if (saver === null) return [];
    return [
      `define SCREEN_SAVER_MILLISECONDS = ${saver.afterMilliseconds};`,
      ...buildEnumDefines("SCREEN_SAVER_MODE", SCREEN_SAVER_SHOWS),
      `define SCREEN_SAVER_MODE = ${saver.show};`,
      ...buildTextConstant("SCREEN_SAVER_TEXT", "SCREEN_SAVER_TEXT_LENGTH", saver.text),
    ];
  },
  placeholders: [{ kind: "function", name: "run_screen_saver", result: "FALSE" }],
};
