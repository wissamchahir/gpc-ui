import { USER_ACTION_NUMBER } from "../actions.ts";
import type { ResolvedMenu, ItemModel } from "../../resolve/model.ts";
import { fillGapsWithShared } from "../../declarations/fill/gaps.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";

export const buildItemKindLines = ({ items }: ResolvedMenu): string[] => [
  buildNumberArray(
    "ITEMS_KIND",
    items.map((item) => item.kind),
  ),
  buildNumberArray(
    "ITEMS_FOLD",
    items.map((item) => item.fold),
  ),
  buildNumberArray("ITEMS_DISPLAY_KIND", items.map(readShapeNumber)),
  buildNumberArray(
    "ITEMS_WHEN",
    items.map((item) => item.when),
  ),
  buildNumberArray(
    "ITEMS_FLOOR",
    items.map((item) => item.setting?.minimum ?? 0),
  ),
  buildNumberArray(
    "ITEMS_SETTING_INDEX",
    fillGapsWithShared(
      items.map((item) =>
        item.action === USER_ACTION_NUMBER || item.kind === KIND_NUMBER.OPTION ? item.slot : null,
      ),
    ),
  ),
];

const SHAPE_NUMBERS: readonly number[] = [KIND_NUMBER.BAR, KIND_NUMBER.SEGMENTS, KIND_NUMBER.RADIO];

const readShapeNumber = (item: ItemModel) =>
  item.kind === KIND_NUMBER.INFO || SHAPE_NUMBERS.includes(item.shape) ? item.shape : item.kind;
