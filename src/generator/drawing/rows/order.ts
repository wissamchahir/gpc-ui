import type { ItemModel, ScreenModel } from "../../resolve/model.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { hasValue } from "../../items/slots.ts";

export function orderItems(screens: ScreenModel[], grouped: ItemModel[][]) {
  const readGroup = (index: number) => {
    const group = grouped[index];
    if (group === undefined) throw new Error("a screen has no items");
    return group;
  };
  const order = screens
    .map((_, index) => index)
    .sort(
      (left, right) => rankItems(readGroup(left)) - rankItems(readGroup(right)) || left - right,
    );
  const items: ItemModel[] = [];
  for (const index of order) {
    const screen = screens[index];
    if (screen === undefined) throw new Error("a screen is missing");
    screen.first = items.length;
    items.push(...readGroup(index));
  }
  return items;
}

const VALUED_KINDS: readonly number[] = [KIND_NUMBER.NUMBER, KIND_NUMBER.INFO, KIND_NUMBER.PROFILE];

const RANK_VALUELESS = 2;

const RANK_MIXED = 1;

const RANK_VALUED = 0;

const hasNoValues = (list: ItemModel[]) =>
  list.every((item) => !hasValue(item) && !VALUED_KINDS.includes(item.kind));

const rankItems = (list: ItemModel[]) => {
  if (hasNoValues(list)) return RANK_VALUELESS;
  return list.every(hasValue) ? RANK_VALUED : RANK_MIXED;
};
