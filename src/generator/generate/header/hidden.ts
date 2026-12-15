import type { ResolvedMenu } from "../../resolve/model.ts";
import { hasHidingWaits, hasWaits } from "./waits.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

const PLACEHOLDER_TEXTS = { arrow: ">", dots: "...", dash: "-", blank: "" } as const;

export function buildHiddenLines(menu: ResolvedMenu): string[] {
  const hasAnyWaits = hasWaits(menu.items);
  const shouldRemove = hasAnyWaits && menu.hidden === "remove";
  return [
    `define WHEN_REMOVES = ${encodeFlag(shouldRemove)};`,
    `define HIDE_REMOVE = ${encodeFlag(shouldRemove || menu.folds.count > 0)};`,
    `define HIDE_PLACEHOLDER = ${encodeFlag(hasAnyWaits && menu.hidden === "placeholder")};`,
    `define HAS_HIDDEN_ITEMS = ${encodeFlag(hasHidingWaits(menu))};`,
    `define HIDE_STRIKE = ${encodeFlag(hasAnyWaits && menu.hidden === "strike")};`,
    `define HIDE_DIM = ${encodeFlag(hasAnyWaits && menu.hidden === "dimmed")};`,
    `define PLACEHOLDER_BLANK = ${encodeFlag(menu.placeholder === "blank")};`,
    `const string PLACEHOLDER_TEXT = "${PLACEHOLDER_TEXTS[menu.placeholder]}";`,
  ];
}
