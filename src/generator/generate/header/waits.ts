import { NO_CONDITION } from "../../menu/row/condition.ts";
import type { ResolvedMenu, ItemModel } from "../../resolve/model.ts";

export const hasWaits = (items: ItemModel[]) => items.some((item) => item.when !== NO_CONDITION);
export const hasHidingWaits = (menu: ResolvedMenu) =>
  hasWaits(menu.items) && menu.hidden !== "dimmed" && menu.hidden !== "strike";
