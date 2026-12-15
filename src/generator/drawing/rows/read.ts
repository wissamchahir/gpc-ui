import { resolveLook, validateLook } from "../../options/catalog.ts";
import { readRowLook } from "../../menu/row/looks.ts";
import type { DrawingItem } from "../../generate/menu-file.ts";
import type { ItemModel } from "../../resolve/model.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { readSettingRow } from "../settings/read.ts";
import type { ModelRow, ReaderState, ModelInfo } from "../state.ts";
import type { ScreenContext, RowState } from "../screens/context.ts";
import { THENS } from "../../menu/schema/then.ts";
import { findActionNumber, USER_ACTION_NUMBER } from "../../generate/actions.ts";
import { NO_CONDITION } from "../../menu/row/condition.ts";
import { findGrouping } from "../../menu/screens/groups.ts";
import { FORMATTED_NUMBER_LIMIT, PLAIN_NUMBER_LIMIT } from "../settings/limits.ts";
import { requireOption } from "../require-option.ts";
import { GAUGE_SCREEN_KINDS } from "../../screens/kinds.ts";

function readRowKind(context: ScreenContext, row: ModelRow, source: DrawingItem, item: ItemModel) {
  const { state, rowState } = context;
  const { kind } = row;
  switch (kind) {
    case "setting":
      return readSettingRow(context, row, source, item);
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
      return readInfoRow(context, row, item);
    case "option":
      return readOptionRow(state, rowState, row, item);
    case "space":
      item.kind = KIND_NUMBER.SPACE;
      return;
    case "action":
    case "hold":
      return readActionRow(state, row, source, item);
    case "choose":
    case "pick":
      break;
    default:
      kind satisfies never;
  }
  state.problems.push(`${row.label}: a ${kind} row is not drawn by the new library yet`);
}

export const MISSING_INFO_MESSAGE = "an info row has no info";

export function readRow(context: ScreenContext, row: ModelRow) {
  const { state, walkedScreen, where, rowState } = context;
  const source = takeRowSource(context, row);
  if (!source) {
    state.problems.push(
      `${where}: the ${row.kind} row ${row.label} has no place in the menu file the new library can draw`,
    );
    return;
  }
  state.problems.push(...validateLook(source.drawing, "item", row.label));
  const item: ItemModel = {
    ...blankItem,
    label: row.label,
    hint: row.help ?? "",
    look: resolveLook("item", [...walkedScreen.chain, readRowLook(source), source.drawing]),
    source,
  };
  readRowKind(context, row, source, item);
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

function readAction(state: ReaderState, row: ModelRow, source: DrawingItem, item: ItemModel) {
  const action = source["do"];
  if (action === "reset") item.action = findActionNumber("RESET");
  else if (action === "close") item.action = findActionNumber("CLOSE");
  else if (action === undefined) {
    item.action = USER_ACTION_NUMBER;
    item.slot = row.argument;
  } else state.problems.push(`${row.label}: a button can reset or close`);
}

function readActionRow(state: ReaderState, row: ModelRow, source: DrawingItem, item: ItemModel) {
  item.kind = KIND_NUMBER.BUTTON;
  readAction(state, row, source, item);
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

function readInfoRow(context: ScreenContext, row: ModelRow, item: ItemModel) {
  const info = context.state.model.infos[row.argument];
  if (info === undefined) throw new Error(MISSING_INFO_MESSAGE);
  item.kind = KIND_NUMBER.INFO;
  item.variable = info.variable;
  item.minimum = info.minimum;
  item.maximum = info.maximum;
  if (info.big) item.span = info.big.span;
  readInfoShape(context, row, info, item);
  if (info.style === "bar" && info.maximum <= info.minimum)
    context.state.problems.push(`${row.label}: a meter needs a highest value above its lowest`);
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

function takeRowSource(
  { screen, walkedScreen, rowState }: ScreenContext,
  row: ModelRow,
): DrawingItem | null | undefined {
  if (GAUGE_SCREEN_KINDS.includes(screen.kind)) return walkedScreen.source;
  if (row.kind === "space") return {};
  if (row.kind === "option") return walkedScreen.items[rowState.sourceIndex - 1];
  return walkedScreen.items[rowState.sourceIndex++];
}
