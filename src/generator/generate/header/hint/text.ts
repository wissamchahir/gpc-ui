import type { ResolvedMenu, ItemModel } from "../../../resolve/model.ts";
import { buildNumberArray, buildStringArray } from "../../../declarations/arrays.ts";

export function buildHintLines({ items }: ResolvedMenu): string[] {
  const hints = findHints(items);
  return [
    buildNumberArray(
      "ITEMS_HINT",
      items.map((item) => hints.indexOf(item.hint)),
    ),
    buildNumberArray(
      "ITEMS_DISABLED_HINT",
      items.map((item) => hints.indexOf(item.whenHelp)),
    ),
    buildStringArray("ITEMS_HINT_TEXT", hints),
  ];
}
export const findHints = (items: ItemModel[]) => [
  "",
  ...new Set(
    [...items.map((item) => item.hint), ...items.map((item) => item.whenHelp)].filter(
      (text) => text !== "",
    ),
  ),
];
