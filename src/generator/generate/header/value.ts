import type { ResolvedMenu } from "../../resolve/model.ts";
import { findRootScreen } from "../../resolve/root-screen.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import {
  findBaseIndex,
  buildSlotDefaults,
  hasHoles,
  hasValue,
  findItemSlot,
} from "../../items/slots.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

const MINIMUM_VALUE_CAPACITY = 1;

export function buildValueLines(menu: ResolvedMenu): string[] {
  const { screens, items } = menu;
  const valueBase = findBaseIndex(items);
  const valueCount = buildSlotDefaults(items).length;
  return [
    `define IS_ROOT_EMPTY = ${encodeFlag(menu.file.menu.items?.length === 0 && !("pages" in menu.file.menu))};`,
    `define ROOT_SCREEN = ${findRootScreen(menu)};`,
    `define ITEM_COUNT = ${items.length};`,
    `define HAS_SINGLE_SCREEN = ${encodeFlag(screens.length === 1)};`,
    `define VALUE_BASE = ${valueBase};`,
    `define VALUE_CAPACITY = ${Math.max(valueCount, MINIMUM_VALUE_CAPACITY)};`,
    `define SETTING_COUNT = ${valueCount};`,
    `define VALUE_HOLES = ${encodeFlag(hasHoles(items))};`,
    buildNumberArray(
      "ITEMS_VALUE_INDEX",
      items.map((item, index) => (hasValue(item) ? findItemSlot(items, index) : 0)),
    ),
  ];
}
