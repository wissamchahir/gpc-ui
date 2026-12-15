import type { ItemModel } from "../resolve/model.ts";
import type { LibraryPart } from "../library/part.ts";
import { fillGapsWithShared } from "../declarations/fill/gaps.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { fillEmpty } from "../declarations/fill/empty.ts";

const BYTE_MASK = 255;

const isHeldButton = (item: ItemModel) =>
  item.kind === KIND_NUMBER.BUTTON && item.source["hold"] === true;

export const holdPart: LibraryPart = {
  name: "hold",
  file: "hold/library",
  isUsed: (menu) => menu.items.some(isHeldButton),
  buildHeader: (menu) => {
    const labelCodes: number[] = [];
    const labelStarts = menu.items.map((item) => {
      if (!isHeldButton(item)) return 0;
      const start = labelCodes.length;
      labelCodes.push(...[...item.label].map((character) => character.charCodeAt(0) & BYTE_MASK));
      return start;
    });
    return [
      buildByteArray(
        "ITEMS_HOLDS",
        fillGapsWithShared(
          menu.items.map((item) =>
            item.kind === KIND_NUMBER.BUTTON ? encodeFlag(isHeldButton(item)) : null,
          ),
        ),
      ),
      buildByteArray("ITEMS_LABEL_START", labelStarts),
      buildByteArray("ITEMS_LABEL_CODES", fillEmpty(labelCodes)),
    ];
  },
  placeholders: [
    { kind: "function", name: "is_hold_required", result: "FALSE" },
    { kind: "function", name: "handle_hold" },
    { kind: "function", name: "draw_hold" },
    { kind: "function", name: "draw_hold_bar" },
  ],
};
