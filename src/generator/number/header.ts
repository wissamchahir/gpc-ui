import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";
import { fillGapsWithShared } from "../declarations/fill/gaps.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { PLAIN_NUMBER_LIMIT } from "../drawing/settings/limits.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

const readUnitStart = (units: string[], item: ItemModel) =>
  item.unit === ""
    ? 0
    : units.slice(0, units.indexOf(item.unit)).reduce((total, unit) => total + unit.length, 0);

export function buildNumberLines(menu: ResolvedMenu): string[] {
  const { items } = menu;
  const numberItems = findNumberItems(items);
  const isFormatted = numberItems.some(
    (item) =>
      item.decimals > 0 ||
      item.unit !== "" ||
      item.minimum < 0 ||
      item.maximum > PLAIN_NUMBER_LIMIT,
  );
  const units = [...new Set(numberItems.map((item) => item.unit).filter((unit) => unit !== ""))];
  return [
    `define HAS_FORMATTED_VALUES = ${encodeFlag(isFormatted)};`,
    `define HAS_SWITCHES = ${encodeFlag(items.some((item) => item.kind === KIND_NUMBER.SWITCH))};`,
    `define HAS_NUMBERS = ${encodeFlag(numberItems.length > 0)};`,
    buildNumberArray(
      "ITEMS_DECIMALS",
      fillGapsWithShared(items.map((item) => (numberItems.includes(item) ? item.decimals : null))),
    ),
    buildNumberArray(
      "ITEMS_UNIT",
      fillGapsWithShared(
        items.map((item) => (numberItems.includes(item) ? readUnitStart(units, item) : null)),
      ),
    ),
    buildNumberArray(
      "ITEMS_UNIT_LENGTH",
      fillGapsWithShared(
        items.map((item) => (numberItems.includes(item) ? item.unit.length : null)),
      ),
    ),
    buildNumberArray(
      "UNIT_CODE",
      [...units.join("")].map((character) => character.charCodeAt(0)),
    ),
  ];
}

const isNumberItem = (item: ItemModel) =>
  item.kind === KIND_NUMBER.NUMBER ||
  item.kind === KIND_NUMBER.RANGE ||
  (item.kind === KIND_NUMBER.INFO && item.shape === KIND_NUMBER.INFO_NUMBER);

export const findNumberItems = (items: ItemModel[]) => items.filter(isNumberItem);
