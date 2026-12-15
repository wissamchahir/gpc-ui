import type { LibraryPart } from "../library/part.ts";
import { buildMessageText, listMessages } from "./words.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { hasPoppingValues, measureToastCapacity } from "../toast/capacity.ts";

export const messagePart: LibraryPart = {
  name: "message",
  file: "message/library",
  isUsed: (menu) => listMessages(menu).length > 0 || hasPoppingValues(menu),
  buildHeader: (menu) => {
    const texts = listMessages(menu).map((name) =>
      buildMessageText(menu, name).slice(0, measureToastCapacity(menu)),
    );
    return buildTextArrays("MESSAGE_TEXT", "MESSAGE_LENGTH", texts);
  },
  placeholders: [
    { kind: "function", name: "show_message" },
    { kind: "function", name: "show_message_value" },
    { kind: "function", name: "show_value" },
    { kind: "function", name: "tick_message" },
    { kind: "function", name: "is_message_blocking", result: "FALSE" },
    { kind: "function", name: "handle_message" },
    { kind: "function", name: "draw_message" },
  ],
};
