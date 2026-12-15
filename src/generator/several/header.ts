import type { ResolvedMenu } from "../resolve/model.ts";
import { buildStringArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

const WIDE_SEVERAL_BITS = 9;

export function buildSeveralLines({ items }: ResolvedMenu): string[] {
  const severals = items.filter((item) => item.kind === KIND_NUMBER.SEVERAL);
  const maximumBits = Math.max(
    0,
    ...severals.map((item) => Math.round(Math.log2(item.maximum + 1))),
  );
  return [
    `define HAS_SEVERAL_ITEMS = ${encodeFlag(severals.length > 0)};`,
    `define SEVERAL_BITS = ${maximumBits};`,
    `define SEVERAL_WIDE = ${encodeFlag(maximumBits > WIDE_SEVERAL_BITS)};`,
    buildStringArray(
      "SEVERAL_TEXT",
      Array.from({ length: severals.length ? maximumBits + 1 : 0 }, (_, count) => `${count} on`),
    ),
  ];
}
