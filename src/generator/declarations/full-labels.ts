import type { ResolvedMenu } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { hasPoppingValues } from "../toast/capacity.ts";
import { buildTextArrays } from "./text/arrays.ts";
import { encodeFlag } from "./encode-flag.ts";

export function buildFullLabels(menu: ResolvedMenu): string[] {
  const isLabelNeeded = menu.items.map(
    (item) =>
      item.fullLabel !== item.label &&
      ((item.kind === KIND_NUMBER.NUMBER && item.target > 0) || hasPoppingValues(menu)),
  );
  const isAnyNeeded = isLabelNeeded.some(Boolean);
  const labels = menu.items.map((item, index) => (isLabelNeeded[index] ? item.fullLabel : ""));
  return [
    `define FULL_LABELS = ${encodeFlag(isAnyNeeded)};`,
    ...buildTextArrays("ITEMS_FULL", "ITEMS_FULL_LENGTH", isAnyNeeded ? labels : []),
  ];
}
