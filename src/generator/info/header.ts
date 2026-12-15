import { findOption } from "../options/catalog.ts";
import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";
import {
  buildFittedLengthArray,
  buildNumberArray,
  buildStringArray,
} from "../declarations/arrays.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { KIND_NUMBER } from "../items/kinds.ts";

const LEGEND_SHOWN = 1;

export function buildLegendLines(menu: ResolvedMenu): string[] {
  const isLegendOn = menu.screens.some(
    (screen) => screen.look.get(findOption("legend", "shown")) === LEGEND_SHOWN,
  );
  const legendWords = buildLegendWords(menu);
  return [
    `define HAS_LEGEND = ${encodeFlag(isLegendOn)};`,
    ...buildEnumDefines("LEGEND_WORD", LEGEND_WORD_NAMES),
    buildNumberArray("ITEMS_LEGEND", menu.items.map(readLegendWordNumber)),
    buildStringArray("LEGEND_WORDS", legendWords),
    buildFittedLengthArray("LEGEND_WORD_LENGTHS", legendWords),
  ];
}

const LEGEND_WORD_NAMES = [
  "none",
  "open",
  "flip",
  "change",
  "run",
  "hold",
  "toggle",
  "pick",
  "fold",
  "unfold",
  "back",
] as const;

type LegendWordName = (typeof LEGEND_WORD_NAMES)[number];

const findLegendWordNumber = (name: LegendWordName) => LEGEND_WORD_NAMES.indexOf(name);

const buildLegendWords = (menu: ResolvedMenu) =>
  LEGEND_WORD_NAMES.map((name) => (name === "none" ? "" : menu.model.words.hints[name]));

const CHANGE_KIND_NUMBERS: readonly number[] = [
  KIND_NUMBER.NUMBER,
  KIND_NUMBER.CHOICE,
  KIND_NUMBER.PROFILE,
  KIND_NUMBER.RANGE,
];

const readLegendWordNumber = (item: ItemModel) => {
  if (item.kind === KIND_NUMBER.SUBMENU) return findLegendWordNumber("open");
  if (item.kind === KIND_NUMBER.SWITCH) return findLegendWordNumber("flip");
  if (CHANGE_KIND_NUMBERS.includes(item.kind)) return findLegendWordNumber("change");
  if (item.kind === KIND_NUMBER.BUTTON) return findLegendWordNumber("run");
  if (item.kind === KIND_NUMBER.PICK) return findLegendWordNumber("toggle");
  if (item.kind === KIND_NUMBER.SEVERAL) return findLegendWordNumber("pick");
  if (item.kind === KIND_NUMBER.FOLD) return findLegendWordNumber("fold");
  return findLegendWordNumber("none");
};
