import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";
import { fillGapsWithShared } from "../declarations/fill/gaps.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { buildSlotDefaults } from "../items/slots.ts";
import { KIND_NUMBER } from "../items/kinds.ts";

export const buildRangeLines = ({ items }: ResolvedMenu): string[] => [
  buildNumberArray(
    "ITEMS_MINIMUM",
    fillGapsWithShared(items.map((item) => (isBoundedItem(item) ? item.minimum : null))),
  ),
  buildNumberArray(
    "ITEMS_MAXIMUM",
    fillGapsWithShared(items.map((item) => (isBoundedItem(item) ? item.maximum : null))),
  ),
  buildNumberArray(
    "ITEMS_CHOICE_MAXIMUM",
    fillGapsWithShared(
      items.map((item) => (item.kind === KIND_NUMBER.CHOICE ? item.maximum : null)),
    ),
  ),
  buildNumberArray(
    "ITEMS_STEP",
    fillGapsWithShared(
      items.map((item) =>
        item.kind === KIND_NUMBER.NUMBER || item.kind === KIND_NUMBER.RANGE ? item.step : null,
      ),
    ),
  ),
  buildNumberArray(
    "ITEMS_GAP",
    fillGapsWithShared(items.map((item) => (item.kind === KIND_NUMBER.RANGE ? item.floor : null))),
  ),
  buildNumberArray("ITEMS_DEFAULT", buildSlotDefaults(items)),
];

const isBoundedItem = (item: ItemModel) =>
  item.kind === KIND_NUMBER.NUMBER ||
  item.kind === KIND_NUMBER.INFO ||
  item.kind === KIND_NUMBER.RANGE;
