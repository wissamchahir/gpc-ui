import type { ResolvedMenu, ItemModel } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { readScreenOption } from "../screens/read.ts";
import { buildByteArray, buildStringArray } from "../declarations/arrays.ts";
import { fillEmpty } from "../declarations/fill/empty.ts";
import type { LibraryPart } from "../library/part.ts";
import { listStarts } from "../measure/starts.ts";
import { isTitlePositionVertical } from "../screens/title-position.ts";
import { THENS } from "../menu/schema/then.ts";

const isEditedNumber = (item: ItemModel) =>
  item.kind === KIND_NUMBER.NUMBER && Boolean(item.target);

const formatEditValue = (value: number, item: ItemModel) =>
  (value / 10 ** item.decimals).toFixed(item.decimals);

const buildEditRangeText = (item: ItemModel) =>
  `${formatEditValue(item.minimum, item)} to ${formatEditValue(item.maximum, item)}${item.unit}`;

function buildEditorTitle(menu: ResolvedMenu): string[] {
  const screen = menu.screens[menu.model.editorScreens.digits];
  if (screen === undefined) throw new Error("the menu has no digits screen");
  const isVertical = isTitlePositionVertical(readScreenOption(screen, "title", "position"));
  const labels = isVertical
    ? menu.items.map((item) => (isEditedNumber(item) ? item.label : ""))
    : [""];
  const codes = labels.join("");
  return [
    buildByteArray("DIGITS_TITLE_FIRST", listStarts(labels.map((label) => label.length))),
    buildByteArray(
      "DIGITS_TITLE_CODE",
      fillEmpty([...codes].map((character) => character.charCodeAt(0))),
    ),
  ];
}

export const digitsPart: LibraryPart = {
  name: "digits",
  file: "digits/library",
  screenKind: "digits",
  isUsed: (menu) => menu.model.editorScreens.digits >= 0,
  buildHeader: (menu) => [
    `define DIGITS_SCREEN = ${menu.model.editorScreens.digits};`,
    `define DIGITS_THEN = ${THENS.indexOf(menu.model.afterDigits)};`,
    buildStringArray(
      "DIGITS_RANGE",
      menu.items.map((item) => (isEditedNumber(item) ? buildEditRangeText(item) : "")),
    ),
    buildByteArray(
      "DIGITS_RANGE_LENGTH",
      menu.items.map((item) => (isEditedNumber(item) ? buildEditRangeText(item).length : 0)),
    ),
    buildByteArray(
      "DIGITS_LENGTH",
      menu.items.map((item) =>
        isEditedNumber(item)
          ? Math.max(item.decimals + 1, String(Math.max(-item.minimum, item.maximum)).length)
          : 0,
      ),
    ),
    ...buildEditorTitle(menu),
  ],
  placeholders: [
    { kind: "define", name: "DIGITS_SCREEN" },
    { kind: "array", name: "DIGITS_LENGTH" },
    { kind: "variable", name: "digits_parent_screen" },
    { kind: "variable", name: "digits_item" },
    { kind: "function", name: "open_digits_screen" },
  ],
};
