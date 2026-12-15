import { buildFullLabels } from "../../declarations/full-labels.ts";
import type { ResolvedMenu } from "../../resolve/model.ts";
import { buildFittedLengthArray, buildStringArray } from "../../declarations/arrays.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";

export const buildLabelLines = (menu: ResolvedMenu): string[] => [
  buildStringArray(
    "ITEMS_LABEL",
    menu.items.map((item) => (item.kind === KIND_NUMBER.CHOOSE ? "" : item.label)),
  ),
  buildFittedLengthArray(
    "ITEMS_LABEL_LENGTH",
    menu.items.map((item) => item.label),
  ),
  ...buildFullLabels(menu),
];
