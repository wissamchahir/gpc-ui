import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { wrap } from "../menu/measure/text.ts";
import { readSteps } from "./pages.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { countTextCharacters } from "../measure/text-width.ts";
import { buildByteArray } from "../declarations/arrays.ts";

const PREVIOUS_TEXT = "Prev";

const NEXT_TEXT = "Next";

const DONE_TEXT = "Done";

export const stepsPart: LibraryPart = {
  name: "steps",
  file: "steps/library",
  screenKind: "steps",
  isUsed: (menu) => listScreensOfKind(menu, "steps").length > 0,
  buildHeader: (menu) => {
    const firsts: number[] = [];
    const counts: number[] = [];
    const titles: string[] = [];
    const lineFirsts: number[] = [];
    const lineCounts: number[] = [];
    const lines: string[] = [];
    for (const screen of menu.screens) {
      const pages = readSteps(screen);
      firsts.push(pages.length ? titles.length : 0);
      counts.push(pages.length);
      for (const page of pages) {
        const wrapped = wrap(String(page.body ?? ""), countTextCharacters(screen, "page"));
        titles.push(String(page.title ?? ""));
        lineFirsts.push(lines.length);
        lineCounts.push(wrapped.length);
        lines.push(...wrapped);
      }
    }
    return [
      buildByteArray("SCREENS_STEP_FIRST", firsts),
      buildByteArray("SCREENS_STEP_COUNT", counts),
      ...buildTextArrays("STEP_TITLE", "STEP_TITLE_LENGTH", titles),
      buildByteArray("STEP_LINE_FIRST", lineFirsts),
      buildByteArray("STEP_LINE_COUNT", lineCounts),
      ...buildTextArrays("STEP_LINE_TEXT", "STEP_LINE_LENGTH", lines),
      `const string TEXT_PREVIOUS = "${PREVIOUS_TEXT}";`,
      `const string TEXT_NEXT = "${NEXT_TEXT}";`,
      `const string TEXT_DONE = "${DONE_TEXT}";`,
    ];
  },
  placeholders: [],
};
