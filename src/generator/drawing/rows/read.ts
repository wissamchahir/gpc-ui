import { resolveLook, validateLook } from "../../options/catalog.ts";
import { readRowLook } from "../../menu/row/looks.ts";
import type { DrawingItem } from "../../generate/menu-file.ts";
import type { ItemModel } from "../../resolve/model.ts";
import type { Path } from "../../menu/problem.ts";
import type { Walked } from "../../resolve/walk-screens.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { readSettingRow } from "../settings/read.ts";
import type { ModelRow, ReaderState, ModelInfo } from "../state.ts";
import type { LocatedSource, ScreenContext, RowState } from "../screens/context.ts";
import { BAR_RANGE_MESSAGE } from "../../menu/schema/item/bar.ts";
import { UNDRAWABLE_ROW_MESSAGE } from "../undrawable-row.ts";
import { THENS } from "../../menu/schema/then.ts";
import { findActionNumber, USER_ACTION_NUMBER } from "../../generate/actions.ts";
import { NO_CONDITION } from "../../menu/row/condition.ts";
import { findGrouping } from "../../menu/screens/groups.ts";
import { FORMATTED_NUMBER_LIMIT, PLAIN_NUMBER_LIMIT } from "../settings/limits.ts";
import { requireOption } from "../require-option.ts";
import { GAUGE_SCREEN_KINDS } from "../../screens/kinds.ts";

function readRowKind(
  context: ScreenContext,
  row: ModelRow,
  located: LocatedSource,
  item: ItemModel,
) {
  const { state, rowState } = context;
  const { source } = located;
  const { kind } = row;
  switch (kind) {
    case "setting":
      return readSettingRow(context, row, located, item);
    case "open":
      item.kind = KIND_NUMBER.SUBMENU;
      item.target = row.argument;
      return;
    case "profile":
      item.kind = KIND_NUMBER.PROFILE;
      return;
    case "header":
      item.kind = KIND_NUMBER.HEADER;
      rowState.foldOver = 0;
      return;
    case "fold":
      return readFoldRow(rowState, row, source, item);
    case "info":
      return readInfoRow(context, row, located.path, item);
    case "option":
      return readOptionRow(state, rowState, row, item);
    case "space":
      item.kind = KIND_NUMBER.SPACE;
      return;
    case "action":
    case "hold":
      return readActionRow(state, row, located, item);
    case "choose":
    case "pick":
      break;
    default:
      kind satisfies never;
  }
  state.problems.push({ path: row.source, message: UNDRAWABLE_ROW_MESSAGE });
}

export const MISSING_INFO_MESSAGE = "an info row has no info";

export function readRow(context: ScreenContext, row: ModelRow) {
  const { state, walkedScreen, rowState } = context;
  const located = takeRowSource(context, row);
  if (!located) {
    state.problems.push({ path: row.source, message: UNDRAWABLE_ROW_MESSAGE });
    return;
  }
  const { source } = located;
  state.problems.push(...validateLook(source.drawing, "item", [...located.path, "drawing"]));
  const item: ItemModel = {
    ...blankItem,
    label: row.label,
    hint: row.help ?? "",
    look: resolveLook("item", [...walkedScreen.chain, readRowLook(source), source.drawing]),
    source,
  };
  readRowKind(context, row, located, item);
  placeInFold(context, row, source, item);
  item.when = row.when;
  item.whenHelp = row.why ?? "";
  rowState.items.push(item);
}

const STAY_THEN = "stay";

const MAIN_THEN = "main";

const HOME_THEN = "home";

const readThen = (source: DrawingItem) => {
  if (source["then"] === undefined) return STAY_THEN;
  if (source["then"] === MAIN_THEN) return HOME_THEN;
  return source["then"];
};

function readAction(state: ReaderState, row: ModelRow, located: LocatedSource, item: ItemModel) {
  const action = located.source["do"];
  if (action === "reset") item.action = findActionNumber("RESET");
  else if (action === "close") item.action = findActionNumber("CLOSE");
  else if (action === undefined) {
    item.action = USER_ACTION_NUMBER;
    item.slot = row.argument;
  } else
    state.problems.push({
      path: [...located.path, "do"],
      message: "A button can only reset the menu or close it. Pick one of them.",
    });
}

function readActionRow(state: ReaderState, row: ModelRow, located: LocatedSource, item: ItemModel) {
  const { source } = located;
  item.kind = KIND_NUMBER.BUTTON;
  readAction(state, row, located, item);
  if (typeof source["confirm"] === "string") item.confirm = source["confirm"];
  const then = readThen(source);
  item.then = Math.max(
    0,
    THENS.findIndex((candidate) => candidate === then),
  );
}

const blankItem: Readonly<ItemModel> = {
  name: "",
  shape: KIND_NUMBER.SWITCH,
  variable: "",
  slot: 0,
  when: NO_CONDITION,
  whenHelp: "",
  floor: 0,
  setting: null,
  confirm: "",
  kind: KIND_NUMBER.SWITCH,
  label: "",
  fullLabel: "",
  hint: "",
  minimum: 0,
  maximum: 1,
  step: 1,
  initial: 0,
  target: 0,
  optionStart: 0,
  action: findActionNumber("NONE"),
  then: THENS.indexOf("stay"),
  look: new Map(),
  source: {},
  fold: 0,
  depth: 0,
  high: 0,
  pick: null,
  graph: null,
  span: 0,
  decimals: 0,
  unit: "",
  shouldWrap: false,
};

function findEnclosingFold(foldOf: Map<object, number>, parent: object | null) {
  for (let ancestor = parent; ancestor; ancestor = findGrouping(ancestor).parent) {
    const fold = foldOf.get(ancestor);
    if (fold !== undefined) return fold;
  }
  return 0;
}

function readFoldRow(rowState: RowState, row: ModelRow, source: DrawingItem, item: ItemModel) {
  item.kind = KIND_NUMBER.FOLD;
  item.target = row.argument;
  rowState.foldOf.set(source, row.argument + 1);
  rowState.foldOver = Array.isArray(source.items) ? 0 : row.argument + 1;
}

const FULL_RANGE_SCREEN_KINDS: readonly string[] = ["gauge", "progress"];

function readInfoShape(context: ScreenContext, row: ModelRow, info: ModelInfo, item: ItemModel) {
  const plotted = context.state.model.graphs.find((graph) => graph.info === row.argument);
  if (plotted) {
    item.shape = KIND_NUMBER.TRACE;
    item.graph = { samples: plotted.samples, every: plotted.everyMilliseconds };
  } else if (info.style === "bar") item.shape = KIND_NUMBER.METER;
  else if (info.style === "switch") item.shape = KIND_NUMBER.INFO_SWITCH;
  else {
    item.shape = KIND_NUMBER.INFO_NUMBER;
    const fullRange = info.unit || FULL_RANGE_SCREEN_KINDS.includes(context.screen.kind);
    item.minimum = Math.max(info.minimum, fullRange ? -FORMATTED_NUMBER_LIMIT : 0);
    item.maximum = Math.min(info.maximum, fullRange ? FORMATTED_NUMBER_LIMIT : PLAIN_NUMBER_LIMIT);
    item.unit = info.unit;
  }
}

function readInfoRow(context: ScreenContext, row: ModelRow, path: Path, item: ItemModel) {
  const info = context.state.model.infos[row.argument];
  if (info === undefined) throw new Error(MISSING_INFO_MESSAGE);
  item.kind = KIND_NUMBER.INFO;
  item.variable = info.variable;
  item.minimum = info.minimum;
  item.maximum = info.maximum;
  if (info.big) item.span = info.big.span;
  readInfoShape(context, row, info, item);
  if (info.style === "bar" && info.maximum <= info.minimum)
    context.state.problems.push({ path: [...path, "bar"], message: BAR_RANGE_MESSAGE });
}

function readOptionRow(state: ReaderState, rowState: RowState, row: ModelRow, item: ItemModel) {
  item.kind = KIND_NUMBER.OPTION;
  item.slot = row.argument;
  if (rowState.radioChoice) state.radioOf.set(item, rowState.radioChoice);
}

function placeInFold(
  { rowState, indent }: ScreenContext,
  row: ModelRow,
  source: DrawingItem,
  item: ItemModel,
) {
  const grouping = findGrouping(row.kind === "space" ? rowState.lastSource : source);
  if (row.kind !== "space") rowState.lastSource = source;
  if (grouping.parent) item.fold = findEnclosingFold(rowState.foldOf, grouping.parent);
  else if (item.kind !== KIND_NUMBER.HEADER && item.kind !== KIND_NUMBER.FOLD)
    item.fold = rowState.foldOver;
  item.depth = grouping.depth;
  if (grouping.depth) {
    const labelX = requireOption("label", "x");
    item.look.set(labelX, (item.look.get(labelX) ?? 0) + grouping.depth * indent);
  }
}

const locateSource = ({ items, paths }: Walked, index: number): LocatedSource | undefined => {
  const source = items[index];
  const path = paths[index];
  return source === undefined || path === undefined ? undefined : { source, path };
};

function takeRowSource(
  { screen, walkedScreen, rowState }: ScreenContext,
  row: ModelRow,
): LocatedSource | undefined {
  if (GAUGE_SCREEN_KINDS.includes(screen.kind))
    return walkedScreen.source
      ? { source: walkedScreen.source, path: walkedScreen.path }
      : undefined;
  if (row.kind === "space") return { source: {}, path: row.source };
  if (row.kind === "option") return locateSource(walkedScreen, rowState.sourceIndex - 1);
  return locateSource(walkedScreen, rowState.sourceIndex++);
}
