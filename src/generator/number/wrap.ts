import type { ResolvedMenu } from "../resolve/model.ts";
import { fillGapsWithShared } from "../declarations/fill/gaps.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export const buildWrapLines = ({ items }: ResolvedMenu): string[] => [
  `define HAS_WRAPPING = ${encodeFlag(items.some((item) => item.shouldWrap))};`,
  buildNumberArray(
    "ITEMS_WRAP",
    fillGapsWithShared(
      items.map((item) => (item.kind === KIND_NUMBER.NUMBER ? Number(item.shouldWrap) : null)),
    ),
  ),
];
