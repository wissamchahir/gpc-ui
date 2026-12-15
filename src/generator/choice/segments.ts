import type { ResolvedMenu } from "../resolve/model.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export function buildSegmentLines({ items }: ResolvedMenu): string[] {
  const segmented = items.filter((item) => item.shape === KIND_NUMBER.SEGMENTS);
  return [
    `define HAS_BARS = ${encodeFlag(items.some((item) => item.shape === KIND_NUMBER.BAR))};`,
    `define HAS_SEGMENTS = ${encodeFlag(segmented.length > 0)};`,
    buildNumberArray(
      "ITEMS_SEGMENT_WIDTH",
      items.map((item) =>
        item.shape === KIND_NUMBER.SEGMENTS
          ? Math.max(...item.setting!.options.map((option) => option.length))
          : 0,
      ),
    ),
  ];
}
