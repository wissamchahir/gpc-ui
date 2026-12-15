import type { ScreenModel } from "../resolve/model.ts";
import { BOX_FIRST, BOX_LAST, markLines } from "../menu/measure/text.ts";
import type { TextLine } from "../menu/model.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { fillEmpty } from "../declarations/fill/empty.ts";
import { listStarts } from "../measure/starts.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { countTextCharacters } from "../measure/text-width.ts";
import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { TEXT_SCREEN_KIND } from "../screens/kinds.ts";
import { buildByteArray } from "../declarations/arrays.ts";

const TEXT_LINE_KINDS = { plain: 0, heading: 1, lit: 2, row: 3 } as const satisfies Record<
  TextLine["kind"],
  number
>;

const isMarkedLine = (line: TextLine) => line.kind !== "plain" || line.box !== 0;

const readTextLayout = (screen: ScreenModel) =>
  screen.kind === TEXT_SCREEN_KIND
    ? markLines(String(screen.source?.["body"] ?? ""), countTextCharacters(screen))
    : { lines: [], lineKinds: [] };

export const textPart: LibraryPart = {
  name: "text",
  file: "text/library",
  screenKind: TEXT_SCREEN_KIND,
  isUsed: (menu) => listScreensOfKind(menu, TEXT_SCREEN_KIND).length > 0,
  buildHeader: (menu) => {
    const layouts = menu.screens.map(readTextLayout);
    const perScreen = layouts.map((layout) => layout.lines);
    const all = perScreen.flat();
    const kinds = layouts.flatMap((layout) => layout.lineKinds);
    const isMarked = kinds.some(isMarkedLine);
    const markedKinds = isMarked ? kinds : [];
    const markedLayouts = isMarked ? layouts : [];
    return [
      buildByteArray("SCREENS_LINE_FIRST", listStarts(perScreen.map((lines) => lines.length))),
      buildByteArray(
        "SCREENS_LINE_COUNT",
        perScreen.map((lines) => lines.length),
      ),
      ...buildTextArrays("LINE_TEXT", "LINE_LENGTH", all),
      `define HAS_TEXT_MARKS = ${encodeFlag(isMarked)};`,
      ...Object.entries(TEXT_LINE_KINDS).map(
        ([kind, code]) => `define LINE_KIND_${kind.toUpperCase()} = ${code};`,
      ),
      buildByteArray("LINE_KIND", fillEmpty(markedKinds.map((line) => TEXT_LINE_KINDS[line.kind]))),
      `define LINE_BOX_FIRST = ${BOX_FIRST};`,
      `define LINE_BOX_LAST = ${BOX_LAST};`,
      buildByteArray("LINE_BOX", fillEmpty(markedKinds.map((line) => line.box))),
      buildByteArray("LINE_VALUE", fillEmpty(markedKinds.map((line) => line.value))),
      buildByteArray(
        "SCREENS_TEXT_MARKED",
        fillEmpty(markedLayouts.map((layout) => encodeFlag(layout.lineKinds.some(isMarkedLine)))),
      ),
    ];
  },
  placeholders: [],
};
