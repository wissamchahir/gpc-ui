import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";
import { ARROW_KINDS, KIND_NUMBER } from "../items/kinds.ts";
import { ANCHOR_COLUMN, ANCHOR_COLUMN_COUNT } from "../measure/anchor-columns.ts";
import { findOption } from "../options/catalog.ts";
import { readScreenOption } from "../screens/read.ts";
import { readFontWidth } from "../measure/font-metrics.ts";
import { pickGivenSize } from "../measure/given-size.ts";
import { countValueCharacters } from "../measure/value-width.ts";

const FOLD_INDENT = 8;

interface RowReader {
  readonly readOption: (part: string, property: string) => number;
  readonly measureInset: (part: string) => number;
  readonly readCellWidth: (part: string) => number;
}

interface RowFit extends RowReader {
  readonly item: ItemModel;
  readonly width: number;
  readonly given: RowOffsets;
  readonly shiftPart: (part: "label" | "value", offset: number) => void;
  readonly labelColumn: number;
  readonly valueColumn: number;
  readonly start: number;
  readonly direction: number;
  readonly characters: number;
  readonly hasSegments: boolean;
  readonly isMovable: boolean;
}

export interface RowOffsets {
  readonly label: number;
  readonly value: number;
}

function measureArrowReach(
  { readOption, measureInset, readCellWidth }: RowReader,
  item: ItemModel,
) {
  const hasArrows = readOption("arrows", "shown") && ARROW_KINDS.includes(item.kind);
  if (!hasArrows) return 0;
  return readCellWidth("arrows") + measureInset("arrows") + readOption("arrows", "spacing");
}

function measureArrowOffset(anchor: number, reach: number) {
  if (anchor === ANCHOR_COLUMN.RIGHT) return -reach;
  if (anchor === ANCHOR_COLUMN.LEFT) return reach;
  return 0;
}

function isValueShown({ item, characters, readOption }: RowFit) {
  return Boolean(characters && readOption("value", "shown") && !item.span);
}

function measureRoom(fit: RowFit) {
  const {
    item,
    width,
    given,
    shiftPart,
    labelColumn,
    valueColumn,
    start,
    direction,
    hasSegments,
    isMovable,
  } = fit;
  const { readOption, measureInset, readCellWidth } = fit;
  const room = width - start - direction * given.label;
  if (!isValueShown(fit)) return room;
  const text = fit.characters * readCellWidth("value");
  const reach = measureArrowReach(fit, item);
  const boxWidth = hasSegments
    ? (text + 3) * (item.maximum + 1) + 1
    : pickGivenSize(readOption("value", "width"), text + 2 * measureInset("value")) + 2 * reach;
  const end = width - readOption("value", "spacing") + given.value;
  if (labelColumn === ANCHOR_COLUMN.CENTER && valueColumn === ANCHOR_COLUMN.CENTER)
    return Math.floor(width / 2 - readCellWidth("label") / 2) - start - given.label;
  if (
    valueColumn === ANCHOR_COLUMN.RIGHT ||
    (labelColumn === ANCHOR_COLUMN.LEFT && valueColumn === ANCHOR_COLUMN.CENTER)
  ) {
    const boundary = end - boxWidth;
    if (labelColumn === ANCHOR_COLUMN.RIGHT && isMovable)
      shiftPart("label", boundary - 1 - (width - start));
    if (labelColumn === ANCHOR_COLUMN.CENTER && isMovable)
      shiftPart("label", (start + boundary - 1) / 2 - width / 2);
    return boundary - 1 - start - Math.max(0, direction * given.label);
  }
  if (labelColumn === valueColumn) return room;
  const boundary = valueColumn === ANCHOR_COLUMN.CENTER ? (width - boxWidth) / 2 : end - boxWidth;
  return room - (width - boundary - direction * given.value + 1);
}

function fitLabel(fit: RowFit, room: number) {
  const { item, readOption, measureInset, readCellWidth } = fit;
  const labelRoom = readOption("label", "width")
    ? Math.min(room, readOption("label", "width"))
    : room;
  const limit = Math.max(
    0,
    Math.floor((labelRoom - 2 * measureInset("label")) / readCellWidth("label")),
  );
  return item.label.length > limit ? item.label.slice(0, limit).trimEnd() : item.label;
}

function shiftValue(fit: RowFit, fitted: string) {
  const { item, width, given, shiftPart, labelColumn, valueColumn, start, hasSegments, isMovable } =
    fit;
  const { readOption, measureInset, readCellWidth } = fit;
  if (
    !isValueShown(fit) ||
    labelColumn !== ANCHOR_COLUMN.LEFT ||
    valueColumn !== ANCHOR_COLUMN.CENTER
  )
    return;
  const used =
    start +
    given.label +
    pickGivenSize(
      readOption("label", "width"),
      fitted.length * readCellWidth("label") + 2 * measureInset("label"),
    );
  const anchor = readOption("value", "anchor") % ANCHOR_COLUMN_COUNT;
  const offset = measureArrowOffset(anchor, measureArrowReach(fit, item));
  if (!hasSegments && isMovable)
    shiftPart(
      "value",
      (used + 1 + width - readOption("value", "spacing")) / 2 - width / 2 - offset,
    );
}

export function fitRow(
  menu: ResolvedMenu,
  screen: ScreenModel,
  item: ItemModel,
  width: number,
  offsets: Map<ItemModel, RowOffsets>,
) {
  const readOption = (part: string, property: string) =>
    item.look.get(findOption(part, property)) ?? readScreenOption(screen, part, property) ?? 0;
  const measureInset = (part: string) => readOption(part, "padding") + readOption(part, "border");
  const readCellWidth = (part: string) => readFontWidth(readOption(part, "fontSize"));
  const findColumn = (part: string) => {
    const anchor = readOption(part, "anchor") % ANCHOR_COLUMN_COUNT;
    const alignment = readOption(part, "align");
    return !readOption(part, "width") && alignment && alignment !== anchor ? alignment : anchor;
  };
  const given = offsets.get(item) ?? {
    label: readOption("label", "x"),
    value: readOption("value", "x"),
  };
  offsets.set(item, given);
  const shiftPart = (part: "label" | "value", offset: number) =>
    item.look.set(findOption(part, "x"), given[part] + Math.round(offset));
  const labelColumn = findColumn("label");
  const valueColumn = findColumn("value");
  const start = readOption("label", "spacing") + (item.kind === KIND_NUMBER.FOLD ? FOLD_INDENT : 0);
  const fit: RowFit = {
    item,
    width,
    given,
    shiftPart,
    labelColumn,
    valueColumn,
    start,
    direction: labelColumn === ANCHOR_COLUMN.RIGHT ? -1 : 1,
    characters: countValueCharacters(menu, item, { kind: "row", screen }),
    hasSegments: item.shape === KIND_NUMBER.SEGMENTS,
    isMovable: item.kind !== KIND_NUMBER.PICK,
    readOption,
    measureInset,
    readCellWidth,
  };
  const fitted = fitLabel(fit, measureRoom(fit));
  shiftValue(fit, fitted);
  return fitted;
}
