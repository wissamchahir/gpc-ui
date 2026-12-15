import { LIST_SCREEN_KIND } from "../../screens/kinds.ts";
import type { ResolvedMenu, ItemModel } from "../../resolve/model.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { hasHidingWaits } from "./waits.ts";

export const isSkippableItem = (item: ItemModel) =>
  item.kind === KIND_NUMBER.HEADER ||
  item.kind === KIND_NUMBER.INFO ||
  item.kind === KIND_NUMBER.SPACE;

export const findSelectableRowCounts = (menu: ResolvedMenu) =>
  menu.screens.map((screen) => {
    const rows = menu.items.slice(screen.first, screen.first + screen.count);
    const last = rows.map(isSkippableItem).lastIndexOf(false);
    return last + 1;
  });
export const canSkipTrailingRows = (menu: ResolvedMenu, reach: number[]) =>
  !hasHidingWaits(menu) &&
  menu.folds.count === 0 &&
  menu.screens.every((screen, index) => {
    const screenReach = reach[index];
    return (
      screen.kind !== LIST_SCREEN_KIND ||
      (screenReach !== undefined &&
        screenReach > 0 &&
        menu.items
          .slice(screen.first, screen.first + screenReach)
          .every((item) => !isSkippableItem(item)))
    );
  });
