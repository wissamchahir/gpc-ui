import {
  NO_CONDITION,
  encodeCondition,
  findConditionIndex,
  isInvertedCondition,
} from "../../menu/row/condition.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import type { ItemModel } from "../../resolve/model.ts";
import type { MenuModel } from "../state.ts";

export function resolveConditions(model: MenuModel, items: ItemModel[]) {
  for (const item of items) {
    if (item.when === NO_CONDITION) continue;
    const target = items.findIndex(
      (candidate) =>
        candidate.setting === model.settings[findConditionIndex(item.when)] &&
        candidate.kind !== KIND_NUMBER.PICK,
    );
    item.when = encodeCondition(target, isInvertedCondition(item.when) ? "inverted" : "normal");
  }
}
