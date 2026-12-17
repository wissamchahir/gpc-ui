import type { LibraryPart } from "../library/part.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildSaveId } from "../save/bits.ts";

export const startPart: LibraryPart = {
  name: "splash-and-welcome",
  file: "start/library",
  isUsed: ({ model }) => model.splash !== null || model.welcome !== null,
  buildHeader: ({ model, save }) => [
    `define HAS_SPLASH = ${encodeFlag(model.splash !== null)};`,
    `define SPLASH_MILLISECONDS = ${model.splash?.milliseconds ?? 0};`,
    `define HAS_WELCOME = ${encodeFlag(model.welcome !== null)};`,
    `define WELCOME_MILLISECONDS = ${model.welcome?.milliseconds ?? 0};`,
    `define WELCOME_ONCE = ${encodeFlag(model.welcome?.once === true)};`,
    `define WELCOME_MARKER = ${save?.id ?? buildSaveId(model.name)};`,
  ],
  placeholders: [
    { kind: "function", name: "begin_start" },
    { kind: "function", name: "is_start_showing", result: "FALSE" },
    { kind: "function", name: "run_start" },
    { kind: "function", name: "skip_start" },
  ],
};
