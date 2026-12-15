import { isInvertedCondition } from "../../menu/row/condition.ts";
import type { ResolvedMenu } from "../../resolve/model.ts";
import { buildSeveralLines } from "../../several/header.ts";
import { hasWaits } from "./waits.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

export const buildItemFlagLines = (menu: ResolvedMenu): string[] => [
  `define HAS_CONDITIONS = ${encodeFlag(hasWaits(menu.items))};`,
  `define HAS_RANGES = ${encodeFlag(menu.items.some((item) => item.kind === KIND_NUMBER.RANGE))};`,
  ...buildSeveralLines(menu),
  `define HAS_INVERTED_CONDITIONS = ${encodeFlag(menu.items.some((item) => isInvertedCondition(item.when)))};`,
  `define HAS_RADIO_OPTIONS = ${encodeFlag(menu.items.some((item) => item.kind === KIND_NUMBER.OPTION))};`,
];
