import type { LibraryPart } from "../library/part.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { buildTextConstant } from "../declarations/text/constant.ts";
import { readWelcomeFooter } from "../welcome/footer.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export const startPart: LibraryPart = {
  name: "splash-and-welcome",
  file: "start/library",
  isUsed: ({ model }) => model.splash !== null || model.welcome !== null,
  buildHeader: (menu) => {
    const { splash, welcome } = menu.model;
    const welcomeLines = welcome?.lines ?? [];
    const title = welcome?.title ?? "";
    const footer = welcome ? readWelcomeFooter(menu) : "";
    return [
      `define HAS_SPLASH = ${encodeFlag(splash !== null)};`,
      `define SPLASH_MILLISECONDS = ${splash?.milliseconds ?? 0};`,
      `define HAS_WELCOME = ${encodeFlag(welcome !== null)};`,
      `define WELCOME_MILLISECONDS = ${welcome?.milliseconds ?? 0};`,
      ...buildTextConstant("WELCOME_TITLE", "WELCOME_TITLE_LENGTH", title),
      `define WELCOME_LINES = ${welcomeLines.length};`,
      ...buildTextArrays("WELCOME_LINE", "WELCOME_LINE_LENGTH", welcomeLines),
      `define WELCOME_FOOTED = ${encodeFlag(footer !== "")};`,
      ...buildTextConstant("WELCOME_FOOTER", "WELCOME_FOOTER_LENGTH", footer),
    ];
  },
  placeholders: [
    { kind: "function", name: "begin_start" },
    { kind: "function", name: "is_start_showing", result: "FALSE" },
    { kind: "function", name: "run_start" },
    { kind: "function", name: "skip_start" },
  ],
};
