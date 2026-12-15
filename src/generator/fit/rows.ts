import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";
import { ARROW_KINDS, KIND_NUMBER, METER_SHAPES } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { findOption } from "../options/catalog.ts";
import { ANCHOR_COLUMN, ANCHOR_COLUMN_COUNT } from "../measure/anchor-columns.ts";
import { readFontHeight, readFontWidth } from "../measure/font-metrics.ts";
import { pickGivenSize } from "../measure/given-size.ts";
import type { RowOffsets } from "./row.ts";
import { fitRow } from "./row.ts";
import { countValueCharacters } from "../measure/value-width.ts";
import { countMeterCells } from "../gauge/meter.ts";
import { readItem } from "../lookup/item.ts";
import { LIST_SCREEN_KIND } from "../screens/kinds.ts";
import { measureStyleBorder } from "../measure/style-border.ts";
import { isFirstScreen } from "./first-screen.ts";
import { readItemOption } from "./item-option.ts";
import type { ScreenLayout } from "./layout.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";

const ARROW_INSET_PROPERTIES: readonly string[] = ["border", "padding", "spacing"];

interface ScreenRows {
  readonly menu: ResolvedMenu;
  readonly screen: ScreenModel;
  readonly index: number;
  readonly statusItemIndexes: readonly number[];
  readonly rows: readonly ItemModel[];
  readonly offsets: Map<ItemModel, RowOffsets>;
  readonly dimensions: {
    readonly width: number;
    readonly height: number;
    readonly areaHeight: number;
    readonly moreUnder: number;
    readonly moreSide: number;
  };
  readonly layout: ScreenLayout;
}

function measureBand({ layout }: ScreenRows, part: string) {
  const { readOption, measureBar } = layout;
  return readOption(part, "shown") ? measureBar(part) + readOption(part, "spacing") : 0;
}

function measureBox({ layout }: ScreenRows, item: ItemModel, part: string) {
  const { readFontSize } = layout;
  const readOwnValue = (property: string) => readItemOption(item, part, property);
  return readOwnValue("shown") && (readOwnValue("border") || readOwnValue("invert"))
    ? pickGivenSize(
        readOwnValue("height"),
        readFontHeight(readFontSize(part)) +
          2 * (readOwnValue("border") + readOwnValue("padding") + readOwnValue("spacing")),
      )
    : 0;
}

function measureTallestBox(input: ScreenRows, rowFitted: ReadonlySet<ItemModel>) {
  const { rows, layout } = input;
  return Math.max(
    0,
    ...rows.map((item) =>
      Math.max(
        measureBox(input, item, "label"),
        item.span || rowFitted.has(item) ? 0 : measureBox(input, item, "value"),
        item.shape === KIND_NUMBER.SEGMENTS ? readFontHeight(layout.readFontSize("value")) + 2 : 0,
      ),
    ),
  );
}

function fitBoxedValues({ screen, rows, layout }: ScreenRows) {
  const { readOption, readFontSize, measureInset } = layout;
  const rowFitted = new Set<ItemModel>();
  if (screen.kind !== LIST_SCREEN_KIND || readOption("row", "height")) return rowFitted;
  const natural =
    Math.max(readFontHeight(readFontSize("label")), readFontHeight(readFontSize("value"))) +
    2 * measureInset("row");
  for (const item of rows) {
    const readOwnValue = (part: string, property: string) => readItemOption(item, part, property);
    const framed =
      readOwnValue("highlight", "shown") &&
      readOwnValue("highlight", "border") &&
      !readOwnValue("highlight", "invert");
    const offset = framed
      ? Math.max(0, readOwnValue("highlight", "border") + 1 - measureInset("row"))
      : 0;
    if (offset) item.look.set(findOption("label", "y"), readOwnValue("label", "y") + offset);
    if (
      item.span ||
      readOwnValue("value", "height") ||
      !readOwnValue("value", "shown") ||
      !(readOwnValue("value", "border") || readOwnValue("value", "invert"))
    ) {
      if (offset) item.look.set(findOption("value", "y"), readOwnValue("value", "y") + offset);
      continue;
    }
    rowFitted.add(item);
    item.look.set(findOption("value", "height"), natural);
    item.look.set(
      findOption("value", "x"),
      readOwnValue("value", "x") -
        (readOwnValue("value", "border") + readOwnValue("value", "padding")) *
          ((readOwnValue("value", "anchor") % ANCHOR_COLUMN_COUNT) - ANCHOR_COLUMN.CENTER),
    );
  }
  return rowFitted;
}

function canDialogFit({ menu, layout }: ScreenRows, questionCharacters: number) {
  const { readOption, readFontSize, measureInset, measureBar } = layout;
  const dialogLayout = readOption("dialog", "layout");
  const border =
    dialogLayout === 1
      ? 0
      : dialogLayout === 2
        ? Math.max(1, readOption("dialog", "border"))
        : readOption("dialog", "border");
  const dialogInset = border + readOption("dialog", "padding");
  const innerWidth =
    (dialogLayout
      ? OLED_WIDTH
      : pickGivenSize(
          readOption("dialog", "width"),
          OLED_WIDTH - 2 * readOption("dialog", "spacing"),
        )) -
    2 * dialogInset;
  const innerHeight =
    (dialogLayout
      ? OLED_HEIGHT
      : pickGivenSize(
          readOption("dialog", "height"),
          OLED_HEIGHT - 2 * readOption("dialog", "spacing"),
        )) -
    2 * dialogInset;
  const answerInset =
    Math.max(
      measureStyleBorder(readOption, "answer"),
      readOption("picked", "shown") ? measureStyleBorder(readOption, "picked") : 0,
    ) + readOption("answer", "padding");
  const answerWidth = Math.max(
    readOption("answer", "width"),
    Math.max(menu.model.words.yes.length, menu.model.words.no.length) *
      readFontWidth(readFontSize("answer")) +
      2 * answerInset,
  );
  const answerHeight = pickGivenSize(
    readOption("answer", "height"),
    readFontHeight(readFontSize("answer")) + 2 * answerInset,
  );
  const isStacked = readOption("answer", "layout") === 1;
  const answersWidth = isStacked ? answerWidth : 2 * answerWidth + readOption("answer", "spacing");
  const answersHeight = isStacked
    ? 2 * answerHeight + readOption("answer", "spacing")
    : answerHeight;
  const questionSpace =
    encodeFlag(Boolean(readOption("question", "shown"))) *
    (measureBar("question") + 2 * readOption("question", "spacing"));
  const questionWidth =
    pickGivenSize(
      readOption("question", "width"),
      questionCharacters * readFontWidth(readFontSize("question")) + 2 * measureInset("question"),
    ) +
    2 * readOption("question", "spacing");
  return (
    answersWidth <= innerWidth &&
    questionWidth <= innerWidth &&
    questionSpace + answersHeight <= innerHeight
  );
}

function measureRowPitch(input: ScreenRows, rowFitted: ReadonlySet<ItemModel>) {
  const { readOption, readFontSize, measureInset } = input.layout;
  return (
    pickGivenSize(
      readOption("row", "height"),
      Math.max(
        readFontHeight(readFontSize("label")),
        readFontHeight(readFontSize("value")),
        measureTallestBox(input, rowFitted),
      ) +
        2 * measureInset("row"),
    ) + readOption("row", "spacing")
  );
}

function measureContent(input: ScreenRows, rowFitted: ReadonlySet<ItemModel>) {
  const { screen, dimensions, layout } = input;
  const { height, moreUnder, moreSide, width } = dimensions;
  const { readOption, measureInset, measureInside } = layout;
  const rowPitch = measureRowPitch(input, rowFitted);
  const hasCounter =
    readOption("scrollbar", "shown") &&
    !readOption("more", "shown") &&
    readOption("scrollbar", "style") === 4;
  const countBand = hasCounter ? measureBand(input, "scrollbar") : 0;
  const listHeight =
    pickGivenSize(
      readOption("list", "height"),
      height -
        Math.max(measureBand(input, "hint"), measureBand(input, "legend")) -
        moreUnder -
        countBand -
        2 * readOption("list", "spacing"),
    ) -
    2 * measureInset("list");
  const hasScrollbar =
    screen.count > Math.max(1, Math.floor((listHeight + readOption("row", "spacing")) / rowPitch));
  const scrollbar =
    readOption("scrollbar", "shown") && !readOption("more", "shown") && !hasCounter && hasScrollbar
      ? pickGivenSize(
          readOption("scrollbar", "width"),
          readOption("scrollbar", "thickness") + 2 * measureInset("scrollbar"),
        ) + readOption("scrollbar", "spacing")
      : 0;
  return (
    pickGivenSize(
      readOption("row", "width"),
      measureInside("list", width - scrollbar - (hasScrollbar ? moreSide : 0)),
    ) -
    2 * measureInset("row")
  );
}

function fitStatusRows(input: ScreenRows, content: number) {
  const { statusItemIndexes, dimensions, layout } = input;
  const { readOption, measureInset, fit } = layout;
  const band = measureBand(input, "status");
  const available =
    (dimensions.areaHeight - band - 2 * measureInset("list") + readOption("row", "spacing")) /
      statusItemIndexes.length -
    readOption("row", "spacing") -
    2 * measureInset("row");
  for (const part of ["label", "value"]) fit(part, 1, content, available);
}

function fitValues(input: ScreenRows, visible: ReadonlySet<ItemModel>, content: number) {
  const { menu, screen, layout } = input;
  const { readFontSize, fit } = layout;
  for (const item of visible) {
    if (
      !item.look.get(findOption("value", "shown")) ||
      item.span ||
      METER_SHAPES.includes(item.shape)
    )
      continue;
    const readValueOption = (property: string) => readItemOption(item, "value", property);
    const hasSegments = item.shape === KIND_NUMBER.SEGMENTS;
    const count = hasSegments ? item.maximum + 1 : 1;
    const hasArrows =
      item.look.get(findOption("arrows", "shown")) && ARROW_KINDS.includes(item.kind);
    const reach = hasArrows
      ? readFontWidth(readFontSize("arrows")) +
        ARROW_INSET_PROPERTIES.reduce(
          (sum, key) => sum + (item.look.get(findOption("arrows", key)) ?? 0),
          0,
        )
      : 0;
    const room = hasSegments
      ? content - 3 * count - 1
      : pickGivenSize(
          readValueOption("width"),
          content - 2 * (readValueOption("spacing") + reach),
        ) -
        2 * (readValueOption("border") + readValueOption("padding"));
    fit("value", count * countValueCharacters(menu, item, { kind: "row", screen }), room);
  }
}

function fitLabels(input: ScreenRows, visible: ReadonlySet<ItemModel>, content: number) {
  const { menu, screen, layout } = input;
  const { readOption, measureInset, measureInside, fit, shrink } = layout;
  for (const item of visible) {
    if (item.confirm) {
      const dialog = measureInside("dialog", OLED_WIDTH);
      fit("question", item.confirm.length, measureInside("question", dialog));
      fit(
        "answer",
        3,
        pickGivenSize(
          readOption("answer", "width"),
          (dialog - readOption("answer", "spacing")) / 2,
        ) -
          2 * measureInset("answer"),
      );
      shrink(["question", "answer"], () => canDialogFit(input, item.confirm.length));
    }
    item.label = fitRow(menu, screen, item, content, input.offsets);
  }
}

function fitRowHeight(input: ScreenRows, rowFitted: ReadonlySet<ItemModel>) {
  const { screen, layout } = input;
  const { readOption, readFontSize, measureInset } = layout;
  if (screen.kind !== LIST_SCREEN_KIND || readOption("row", "height")) return;
  const tallest = measureTallestBox(input, rowFitted);
  if (
    tallest > Math.max(readFontHeight(readFontSize("label")), readFontHeight(readFontSize("value")))
  )
    screen.look.set(findOption("row", "height"), tallest + 2 * measureInset("row"));
}

function fitMeterSteps({ screen, rows, layout }: ScreenRows) {
  for (const item of rows) {
    if (item.shape !== KIND_NUMBER.BAR || !item.setting || item.setting.isStepGiven) continue;
    const pixels = countMeterCells(screen) * readFontWidth(layout.readFontSize("value"));
    item.step = Math.max(item.setting.step, Math.ceil((item.maximum - item.minimum) / pixels));
  }
}

export function fitScreenRows(input: ScreenRows) {
  const { menu, screen, index, statusItemIndexes, rows } = input;
  const hasStatusRows = isFirstScreen(index) && statusItemIndexes.length > 0;
  if (screen.kind !== LIST_SCREEN_KIND && !hasStatusRows) return;
  const rowFitted = fitBoxedValues(input);
  const content = measureContent(input, rowFitted);
  if (hasStatusRows) fitStatusRows(input, content);
  const visible = new Set([
    ...(screen.kind === LIST_SCREEN_KIND ? rows : []),
    ...(isFirstScreen(index) ? statusItemIndexes.map((position) => readItem(menu, position)) : []),
  ]);
  fitValues(input, visible, content);
  fitLabels(input, visible, content);
  fitRowHeight(input, rowFitted);
  fitMeterSteps(input);
}
