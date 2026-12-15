import type { ResolvedMenu, ItemModel } from "../../resolve/model.ts";
import { fillGapsInLine } from "../../declarations/fill/gaps.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import { hasChoicePicker } from "../../choice/header.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { findItemSlot } from "../../items/slots.ts";

export function buildTargetLines({ items }: ResolvedMenu): string[] {
  const hasPicker = hasChoicePicker(items);
  return [
    buildNumberArray(
      "ITEMS_TARGET",
      fillGapsInLine(
        items.map((item) =>
          item.kind === KIND_NUMBER.CHOICE && hasPicker ? item.target : readTarget(items, item),
        ),
      ),
    ),
    buildNumberArray(
      "ITEMS_OPTION",
      fillGapsInLine(
        items.map((item) => (item.kind === KIND_NUMBER.CHOICE ? item.optionStart : null)),
      ),
    ),
  ];
}
const TARGET_KIND_NUMBERS: readonly number[] = [
  KIND_NUMBER.SUBMENU,
  KIND_NUMBER.FOLD,
  KIND_NUMBER.SEVERAL,
  KIND_NUMBER.OPTION,
];
const findPickedSlot = (items: ItemModel[], item: ItemModel, pickerKind: number) =>
  findItemSlot(
    items,
    items.findIndex(
      (candidate) => candidate.kind === pickerKind && candidate.pick === item.setting,
    ),
  );

function readTarget(items: ItemModel[], item: ItemModel) {
  if (TARGET_KIND_NUMBERS.includes(item.kind)) return item.target;
  if (item.kind === KIND_NUMBER.PICK) return findPickedSlot(items, item, KIND_NUMBER.SEVERAL);
  if (item.kind === KIND_NUMBER.CHOOSE) return findPickedSlot(items, item, KIND_NUMBER.CHOICE);
  return null;
}
