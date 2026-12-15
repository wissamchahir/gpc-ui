import type { ResolvedMenu } from "../../resolve/model.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

export const buildSpanLines = ({ items }: ResolvedMenu): string[] => [
  `define HAS_BIG_VALUES = ${encodeFlag(items.some((item) => item.span > 0))};`,
  buildNumberArray(
    "ITEMS_SPAN",
    items.map((item) => item.span),
  ),
];
