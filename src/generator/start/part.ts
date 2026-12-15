import type { ResolvedMenu } from "../resolve/model.ts";
import type { LibraryPart } from "../library/part.ts";
import { buildImageRecord, buildInvertedImageRecord } from "../declarations/image-record.ts";
import { readPictureRows } from "../picture/rows.ts";
import { readMenuName } from "../lookup/menu-name.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { buildTextConstant } from "../declarations/text/constant.ts";
import { readWelcomeFooter } from "../welcome/footer.ts";
import { readWelcomeTitle } from "../welcome/title.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { MILLISECONDS_PER_SECOND } from "../menu/limits.ts";
import { DEFAULT_SPLASH_SECONDS } from "../splash/schema.ts";

interface StartFile {
  splash?: { pixels?: unknown; text?: unknown; seconds?: unknown; invert?: unknown };
  welcome?: { title?: unknown; lines?: unknown; footer?: unknown; seconds?: unknown };
}

const readStart = (menu: ResolvedMenu) => menu.file as StartFile;

const convertToMilliseconds = (seconds: unknown, fallback: number) =>
  Math.round((typeof seconds === "number" ? seconds : fallback) * MILLISECONDS_PER_SECOND);

export const startPart: LibraryPart = {
  name: "splash-and-welcome",
  file: "start/library",
  isUsed: (menu) => readStart(menu).splash !== undefined || readStart(menu).welcome !== undefined,
  buildHeader: (menu) => {
    const { splash, welcome } = readStart(menu);
    const rows = readPictureRows(splash?.pixels);
    const picture =
      splash?.invert === true ? buildInvertedImageRecord(rows) : buildImageRecord(rows);
    const splashText = splash ? String(splash.text ?? readMenuName(menu)) : "";
    const welcomeLines = Array.isArray(welcome?.lines) ? welcome.lines.map(String) : [];
    const title = welcome ? readWelcomeTitle(welcome) : "";
    const footer = welcome ? readWelcomeFooter(menu) : "";
    return [
      `define HAS_SPLASH = ${encodeFlag(Boolean(splash))};`,
      `define SPLASH_MILLISECONDS = ${convertToMilliseconds(splash?.seconds, DEFAULT_SPLASH_SECONDS)};`,
      `define SPLASH_PICTURE = ${encodeFlag(rows.length > 0)};`,
      `define SPLASH_WIDTH = ${picture.width};`,
      `define SPLASH_HEIGHT = ${picture.height};`,
      `const image SPLASH_IMAGE[] = { ${picture.record} };`,
      ...buildTextConstant("SPLASH_TEXT", "SPLASH_LENGTH", splashText),
      `define HAS_WELCOME = ${encodeFlag(Boolean(welcome))};`,
      `define WELCOME_MILLISECONDS = ${convertToMilliseconds(welcome?.seconds, 0)};`,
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
