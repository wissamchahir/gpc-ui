import type { ItemModel } from "../resolve/model.ts";
import { KIND_NUMBER } from "./kinds.ts";

const SINGLE_VALUE_KINDS: readonly number[] = [
  KIND_NUMBER.SWITCH,
  KIND_NUMBER.NUMBER,
  KIND_NUMBER.CHOICE,
  KIND_NUMBER.SEVERAL,
];
const RANGE_WIDTH = 2;
const SINGLE_VALUE_WIDTH = 1;
const NO_VALUE_WIDTH = 0;
const MINIMUM_HOLES = 2;

const isRangeItem = (item: ItemModel) => item.kind === KIND_NUMBER.RANGE;
const readItemWidth = (item: ItemModel) => {
  if (isRangeItem(item)) return RANGE_WIDTH;
  return SINGLE_VALUE_KINDS.includes(item.kind) ? SINGLE_VALUE_WIDTH : NO_VALUE_WIDTH;
};
export const hasValue = (item: ItemModel) => readItemWidth(item) > 0;
export const findBaseIndex = (items: ItemModel[]) => Math.max(items.findIndex(hasValue), 0);
const countHoles = (items: ItemModel[]) => {
  const lastIndex = items.map(hasValue).lastIndexOf(true);
  if (lastIndex === -1) return 0;
  return lastIndex + 1 - findBaseIndex(items) - items.filter(hasValue).length;
};
export const hasHoles = (items: ItemModel[]) =>
  countHoles(items) >= MINIMUM_HOLES || items.some(isRangeItem);
export const findItemSlot = (items: ItemModel[], index: number) =>
  hasHoles(items)
    ? items.slice(0, index).reduce((total, item) => total + readItemWidth(item), 0)
    : index - findBaseIndex(items);
export const listItemDefaults = (item: ItemModel) =>
  isRangeItem(item) ? [item.initial, item.high] : [item.initial];
export const buildSlotDefaults = (items: ItemModel[]) =>
  (hasHoles(items)
    ? items.filter(hasValue)
    : items.slice(
        findBaseIndex(items),
        items.reduce((end, item, index) => (hasValue(item) ? index + 1 : end), 0),
      )
  ).flatMap(listItemDefaults);
