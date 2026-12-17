import type { LibraryPart } from "../library/part.ts";

export const screenSaverPart: LibraryPart = {
  name: "screen-saver",
  file: "screen-saver/library",
  isUsed: ({ model }) => model.screenSaver !== null,
  buildHeader: ({ model }) => [
    `define SCREEN_SAVER_MILLISECONDS = ${model.screenSaver?.afterMilliseconds ?? 0};`,
  ],
  placeholders: [{ kind: "function", name: "run_screen_saver", result: "FALSE" }],
};
