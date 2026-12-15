import type { LibraryPart } from "../library/part.ts";
import { hasSaveToast } from "../toast/capacity.ts";
import { layoutFullMessage } from "./full-layout.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildStringArray } from "../declarations/arrays.ts";

export const savedPart: LibraryPart = {
  name: "saved-message",
  file: "saved/library",
  isUsed: (menu) => hasSaveToast(menu) && menu.model.saved.show === "screen",
  buildHeader: (menu) => {
    const { text, full } = menu.model.saved;
    if (full === null) throw new TypeError("Cannot read properties of null (reading 'hasFrame')");
    const placement = layoutFullMessage(text, full);
    const wrappedLine = placement.wrapped;
    return [
      `define HAS_SAVED_FRAME = ${encodeFlag(full.hasFrame)};`,
      `define SAVED_ICON = ${full.icon};`,
      `define SAVED_ICON_X = ${placement.iconX};`,
      `define SAVED_ICON_Y = ${placement.iconY};`,
      `define SAVED_FONT_SIZE = OLED_FONT_${placement.font.toUpperCase()};`,
      `define SAVED_X = ${placement.x};`,
      `define SAVED_Y = ${placement.y};`,
      `define IS_SAVED_WRAPPED = ${encodeFlag(Boolean(wrappedLine))};`,
      `define SAVED_SECOND_LINE_X = ${wrappedLine?.x ?? 0};`,
      `define SAVED_SECOND_LINE_Y = ${wrappedLine?.y ?? 0};`,
      buildStringArray("SAVED_LINES", [wrappedLine?.first ?? text, wrappedLine?.second ?? ""]),
    ];
  },
  placeholders: [{ kind: "function", name: "draw_saved_message" }],
};
