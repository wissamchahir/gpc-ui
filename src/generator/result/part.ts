import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { listStarts } from "../measure/starts.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { buildByteArray } from "../declarations/arrays.ts";

export const resultPart: LibraryPart = {
  name: "result",
  file: "result/library",
  screenKind: "result",
  isUsed: (menu) => listScreensOfKind(menu, "result").length > 0,
  buildHeader: (menu) => {
    const screenLines = menu.screens.map((screen) =>
      screen.kind === "result" ? screen.lines.map((line) => line.trimStart()) : [],
    );
    const lines = screenLines.flat();
    const finishes = menu.model.screens
      .slice(0, menu.screens.length)
      .map((screen) => (screen.kind === "result" ? menu.model.finishes[screen.argument] : null));
    return [
      buildByteArray(
        "RESULT_FIRST",
        listStarts(screenLines.map((screenLine) => screenLine.length)),
      ),
      buildByteArray(
        "RESULT_COUNT",
        menu.screens.map((screen) => (screen.kind === "result" ? screen.lines.length : 0)),
      ),
      buildByteArray(
        "RESULT_ICON",
        finishes.map((finish) => finish?.icon ?? 0),
      ),
      buildByteArray(
        "RESULT_ACTION",
        finishes.map((finish) => (finish?.action ?? -1) + 1),
      ),
      ...buildTextArrays("RESULT_TEXT", "RESULT_LENGTH", lines),
    ];
  },
  placeholders: [],
};
