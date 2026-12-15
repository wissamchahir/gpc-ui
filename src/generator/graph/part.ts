import type { ResolvedMenu } from "../resolve/model.ts";
import { findConstantValue } from "../../simulator/device/constants.ts";
import type { LibraryPart } from "../library/part.ts";
import { countSampleWords, listWordStarts } from "./words.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";
import { findIndexOrFirst } from "../lookup/index-or-first.ts";
import { findSettingIndex } from "../lookup/setting-index.ts";
import { readItem } from "../lookup/item.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { buildTextArrays } from "../declarations/text/arrays.ts";
import { buildByteArray, buildNumberArray } from "../declarations/arrays.ts";

const TRIGGER_INPUT = /_(L2|R2|LT|RT|ZL|ZR)$/i;

const STICK_INPUT = /_(LX|LY|RX|RY)$/i;

const MOTION_INPUT = /_(ACC|GYRO)/i;

const CONTROLLER_INPUT = /^(PS[345]|XB[1X]|SWI|WII|PS4)_/i;

type GraphSource =
  | { readonly kind: "setting"; readonly item: number }
  | { readonly kind: "input"; readonly value: number };

interface Reach {
  readonly minimum: number;
  readonly maximum: number;
}

const PERCENT_REACH: Reach = { minimum: 0, maximum: 100 };

const STICK_REACH: Reach = { minimum: -100, maximum: 100 };

const MOTION_REACH: Reach = { minimum: STORED_MINIMUM, maximum: STORED_MAXIMUM };

const readInputReach = (name: string): Reach => {
  if (TRIGGER_INPUT.test(name)) return PERCENT_REACH;
  if (STICK_INPUT.test(name)) return STICK_REACH;
  if (MOTION_INPUT.test(name)) return MOTION_REACH;
  return PERCENT_REACH;
};

function findGraphSource(menu: ResolvedMenu, name: string): GraphSource {
  const item = findSettingIndex(menu, name);
  if (item !== undefined) return { kind: "setting", item };
  const value = findConstantValue(name.toUpperCase());
  if (value === undefined || !CONTROLLER_INPUT.test(name))
    throw new Error(
      `a graph plots a controller input, like "PS5_R2", or the id of a setting in the menu; "${name}" is neither`,
    );
  return { kind: "input", value };
}

const readSourceNumber = (source: GraphSource) =>
  source.kind === "setting" ? source.item : source.value;

const readSourceReach = (menu: ResolvedMenu, source: GraphSource, name: string): Reach => {
  if (source.kind === "input") return readInputReach(name);
  const item = readItem(menu, source.item);
  return {
    minimum: item.minimum,
    maximum: item.kind === KIND_NUMBER.SWITCH ? 1 : item.maximum,
  };
};

export const graphPart: LibraryPart = {
  name: "graph",
  file: "graph/library",
  screenKind: "graph",
  isUsed: (menu) => listScreensOfKind(menu, "graph").length > 0,
  buildHeader: (menu) => {
    const graphs = menu.model.graphs;
    const plotted = graphs.map((graph) => {
      const source = findGraphSource(menu, graph.variable);
      return { graph, source, reach: readSourceReach(menu, source, graph.variable) };
    });
    const sources = plotted.map(({ source }) => source);
    const words = graphs.map((graph) => countSampleWords(graph.samples));
    const first = listWordStarts(words);
    const digits = graphs.map((graph) =>
      Math.max(String(graph.minimum).length, String(graph.maximum).length),
    );
    const widest = Math.max(
      ...plotted.flatMap(({ graph, reach }) => [
        Math.abs(Math.max(graph.minimum, reach.minimum)),
        Math.abs(Math.min(graph.maximum, reach.maximum)),
      ]),
    );
    const units = graphs.map((graph) => graph.unit);
    return [
      `define GRAPH_COUNT = ${graphs.length};`,
      `define GRAPH_WORDS = ${words.reduce((sum, count) => sum + count, 0)};`,
      `define GRAPH_SIGNED = ${encodeFlag(plotted.some(({ reach }) => reach.minimum < 0))};`,
      `define GRAPH_POWER = ${10 ** (String(widest).length - 1)};`,
      buildByteArray(
        "GRAPH_CLAMPS",
        plotted.map(({ graph, reach }) =>
          encodeFlag(!(reach.minimum >= graph.minimum && reach.maximum <= graph.maximum)),
        ),
      ),
      buildByteArray(
        "SCREENS_GRAPH",
        menu.screens.map((_, index) => findIndexOrFirst(graphs, (graph) => graph.screen === index)),
      ),
      buildByteArray(
        "GRAPH_FROM_SETTING",
        sources.map((source) => encodeFlag(source.kind === "setting")),
      ),
      buildNumberArray("GRAPH_SOURCE", sources.map(readSourceNumber)),
      buildNumberArray(
        "GRAPH_MINIMUM",
        graphs.map((graph) => graph.minimum),
      ),
      buildNumberArray(
        "GRAPH_MAXIMUM",
        graphs.map((graph) => graph.maximum),
      ),
      buildByteArray(
        "GRAPH_SAMPLE_COUNT",
        graphs.map((graph) => graph.samples),
      ),
      buildByteArray("GRAPH_FIRST_WORD", first),
      buildNumberArray(
        "GRAPH_EVERY",
        graphs.map((graph) => graph.everyMilliseconds),
      ),
      buildByteArray("GRAPH_DIGITS", digits),
      ...buildTextArrays("GRAPH_UNIT", "GRAPH_UNIT_LENGTH", units),
    ];
  },
  placeholders: [],
};
