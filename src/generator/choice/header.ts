import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export function buildChoiceLines({ items }: ResolvedMenu): string[] {
  const choiceItems = findChoiceItems(items);
  return [
    `define HAS_CHOICES = ${encodeFlag(choiceItems.some((item) => item.pick))};`,
    `define HAS_PLAIN_CHOICES = ${encodeFlag(items.every((item) => item.kind === KIND_NUMBER.CHOICE && !item.target))};`,
    `define CHOICE_OPTIONS_MAXIMUM = ${choiceItems.length ? Math.max(...choiceItems.map((item) => item.maximum + 1)) : 0};`,
  ];
}

const findChoiceItems = (items: readonly ItemModel[]) =>
  items.filter((item) => item.kind === KIND_NUMBER.CHOICE);

export const hasChoicePicker = (items: readonly ItemModel[]) =>
  items.some((item) => item.kind === KIND_NUMBER.CHOICE && item.pick);
