import type { ResolvedMenu, ItemModel } from "../../resolve/model.ts";
import { buildNumberArray } from "../../declarations/arrays.ts";
import { countSampleWords, listWordStarts } from "../../graph/words.ts";
import { encodeFlag } from "../../declarations/encode-flag.ts";

const MINIMUM_TRACE_COUNT = 1;
const MINIMUM_TRACE_WORDS = 1;

export function buildTraceLines(menu: ResolvedMenu): string[] {
  const { screens, items } = menu;
  const plottedItems = findPlots(items);
  const plotItems: readonly ItemModel[] = plottedItems;
  const wordCounts = plottedItems.map((item) => countSampleWords(item.graph.samples));
  const itemIndices = plottedItems.map((item) => items.indexOf(item));
  return [
    `define HAS_TRACES = ${encodeFlag(plottedItems.length > 0)};`,
    `define TRACE_COUNT = ${Math.max(plottedItems.length, MINIMUM_TRACE_COUNT)};`,
    `define TRACE_WORDS = ${Math.max(
      wordCounts.reduce((total, count) => total + count, 0),
      MINIMUM_TRACE_WORDS,
    )};`,
    buildNumberArray(
      "ITEMS_TRACE",
      items.map((item) => (item.graph ? plotItems.indexOf(item) : 0)),
    ),
    buildNumberArray("TRACE_ITEM", itemIndices),
    buildNumberArray(
      "TRACE_SCREEN",
      itemIndices.map((itemIndex) =>
        screens.findIndex(
          (screen) => screen.first <= itemIndex && itemIndex < screen.first + screen.count,
        ),
      ),
    ),
    buildNumberArray(
      "TRACE_EVERY",
      plottedItems.map((item) => item.graph.every),
    ),
    buildNumberArray(
      "TRACE_CAPACITY",
      plottedItems.map((item) => item.graph.samples),
    ),
    buildNumberArray("TRACE_WORD", listWordStarts(wordCounts)),
  ];
}
type PlotItem = ItemModel & { graph: NonNullable<ItemModel["graph"]> };
const isPlotItem = (item: ItemModel): item is PlotItem => item.graph !== null;

const findPlots = (items: ItemModel[]) => items.filter(isPlotItem);
