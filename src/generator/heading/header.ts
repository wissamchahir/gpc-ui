import type { ResolvedMenu } from "../resolve/model.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export function buildFoldLines({ items, folds }: ResolvedMenu): string[] {
  const foldParents = Array.from({ length: folds.count }, (_, fold) => {
    const row = items.find((item) => item.kind === KIND_NUMBER.FOLD && item.target === fold);
    return row ? row.fold : 0;
  });
  return [
    `define HAS_FOLDABLE_ITEMS = ${encodeFlag(folds.count > 0)};`,
    `define FOLD_NESTED = ${encodeFlag(foldParents.some((parent) => parent > 0))};`,
    buildNumberArray("FOLD_PARENT", foldParents),
  ];
}
