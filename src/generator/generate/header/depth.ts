import type { ResolvedMenu } from "../../resolve/model.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

export const buildDepthLines = ({ items }: ResolvedMenu): string[] => [
  `define HAS_NESTED_ITEMS = ${encodeFlag(items.some((item) => item.depth > 0))};`,
  buildNumberArray(
    "ITEMS_DEPTH",
    items.map((item) => item.depth),
  ),
];
