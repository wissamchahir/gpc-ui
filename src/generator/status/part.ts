import type { LibraryPart } from "../library/part.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { readItem } from "../lookup/item.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { fillEmpty } from "../declarations/fill/empty.ts";
import { readMenuName } from "../lookup/menu-name.ts";
import { isStatusOn } from "./visibility.ts";
import { listStatusItems } from "./items.ts";
import { buildTextConstant } from "../declarations/text/constant.ts";

export const statusPart: LibraryPart = {
  name: "status",
  file: "status/library",
  isUsed: isStatusOn,
  buildHeader: (menu) => {
    const name = readMenuName(menu);
    const status = menu.model.status;
    const shownItems = listStatusItems(menu);
    const hint = shownItems.length === 0 && typeof status?.hint === "string" ? status.hint : "";
    return [
      ...buildTextConstant("STATUS_NAME", "STATUS_NAME_LENGTH", name),
      `define HAS_STATUS_ROWS = ${encodeFlag(shownItems.length > 0)};`,
      `define STATUS_COUNT = ${shownItems.length};`,
      `define IS_STATUS_LIVE = ${encodeFlag(shownItems.some((index) => readItem(menu, index).kind === KIND_NUMBER.INFO))};`,
      buildByteArray("STATUS_ITEM", fillEmpty(shownItems)),
      `define HAS_STATUS_HINT = ${encodeFlag(hint !== "")};`,
      ...buildTextConstant("STATUS_HINT_TEXT", "STATUS_HINT_LENGTH", hint),
    ];
  },
  placeholders: [
    { kind: "define", name: "HAS_STATUS_ROWS" },
    { kind: "variable", name: "status_row_offset" },
    { kind: "function", name: "get_status_strip_height", result: "0" },
    { kind: "function", name: "wake_status" },
    { kind: "function", name: "run_status" },
  ],
};
