import type { ResolvedMenu } from "../../resolve/model.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import {
  findSelectableRowCounts,
  canSkipTrailingRows,
  isSkippableItem,
} from "./selectable-rows.ts";
import { hasHidingWaits } from "./waits.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

export function buildSkipLines(menu: ResolvedMenu): string[] {
  const reach = findSelectableRowCounts(menu);
  const canTrimTrailingRows = canSkipTrailingRows(menu, reach);
  const hasHiddenRows = hasHidingWaits(menu);
  return [
    `define HAS_SKIPPED_ITEMS = ${encodeFlag(!canTrimTrailingRows && menu.items.some((item) => isSkippableItem(item) || hasHiddenRows || menu.folds.count > 0))};`,
    `define HAS_TRAILING_ROWS = ${encodeFlag(canTrimTrailingRows && menu.items.some(isSkippableItem))};`,
    buildNumberArray("SCREENS_SELECTABLE", reach),
  ];
}
