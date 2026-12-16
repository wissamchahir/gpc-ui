import type { DrawingItem } from "../../generate/menu-file.ts";
import type { ItemModel } from "../../resolve/model.ts";
import type { ModelRow, ModelSetting, ReaderState } from "../state.ts";
import type { LocatedSource, ScreenContext } from "../screens/context.ts";
import type { Path } from "../../menu/problem.ts";
import { UNDRAWABLE_ROW_MESSAGE } from "../undrawable-row.ts";
import { FORMATTED_NUMBER_LIMIT } from "./limits.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";

export function readSettingRow(
  context: ScreenContext,
  row: ModelRow,
  located: LocatedSource,
  item: ItemModel,
) {
  const { state } = context;
  const { source, path } = located;
  const setting = state.model.settings[row.argument];
  if (setting === undefined) throw new Error("a setting row has no setting");
  item.name = setting.name;
  item.setting = setting;
  const { style } = setting;
  switch (style) {
    case "number":
    case "bar":
      return readNumberSetting(state, row, path, setting, item);
    case "choice":
      return readChoiceSetting(context, row, source, setting, item);
    case "switch":
      item.initial = setting.initial;
      return;
    case "range":
      return readRangeSetting(state, row, path, setting, item);
    case "several":
      return readSeveralSetting(state, setting, item);
    case "profile":
      break;
    default:
      style satisfies never;
  }
  state.problems.push({ path: row.source, message: UNDRAWABLE_ROW_MESSAGE });
}

function applySettingValues(item: ItemModel, setting: ModelSetting): void {
  item.minimum = setting.minimum;
  item.maximum = setting.maximum;
  item.step = setting.step;
  item.initial = setting.initial;
  item.decimals = setting.decimals;
  item.unit = setting.unit;
}

function checkNumberLimit(state: ReaderState, path: Path, setting: ModelSetting) {
  const message = `Use a number from -${FORMATTED_NUMBER_LIMIT} to ${FORMATTED_NUMBER_LIMIT}.`;
  if (setting.minimum < -FORMATTED_NUMBER_LIMIT)
    state.problems.push({ path: [...path, "minimum"], message });
  if (setting.maximum > FORMATTED_NUMBER_LIMIT)
    state.problems.push({ path: [...path, "maximum"], message });
}

function readChoiceSetting(
  context: ScreenContext,
  row: ModelRow,
  source: DrawingItem,
  setting: ModelSetting,
  item: ItemModel,
) {
  const { state, rowState } = context;
  item.kind = KIND_NUMBER.CHOICE;
  if (setting.hasSegments) item.shape = KIND_NUMBER.SEGMENTS;
  if (source["look"] === "radio") {
    item.shape = KIND_NUMBER.RADIO;
    rowState.radioChoice = item;
  }
  item.maximum = setting.options.length - 1;
  item.initial = setting.initial;
  item.optionStart = registerOptionStart(state, setting.options);
  if (row.edit) {
    item.target = row.edit - 1;
    item.pick = setting;
    state.choices.set(row.edit - 1, { item });
  }
}

function readNumberSetting(
  state: ReaderState,
  row: ModelRow,
  path: Path,
  setting: ModelSetting,
  item: ItemModel,
) {
  item.kind = KIND_NUMBER.NUMBER;
  if (row.edit) item.target = state.model.editorScreens.digits;
  if (setting.style === "bar") item.shape = KIND_NUMBER.BAR;
  if (setting.span) item.span = setting.span;
  applySettingValues(item, setting);
  item.shouldWrap = setting.shouldWrap;
  checkNumberLimit(state, path, setting);
}

function readRangeSetting(
  state: ReaderState,
  row: ModelRow,
  path: Path,
  setting: ModelSetting,
  item: ItemModel,
) {
  const high = state.model.settings[row.argument + 1];
  if (high === undefined) throw new Error("a range row has no high setting");
  item.kind = KIND_NUMBER.RANGE;
  applySettingValues(item, setting);
  item.high = high.initial;
  item.floor = setting.gap;
  checkNumberLimit(state, path, setting);
}

const OPTION_KEY_SEPARATOR = "\u0000";

function registerOptionStart(state: ReaderState, choiceOptions: string[]) {
  const key = choiceOptions.join(OPTION_KEY_SEPARATOR);
  const known = state.optionStarts.get(key);
  if (known !== undefined) return known;
  const start = state.options.length;
  state.optionStarts.set(key, start);
  state.options.push(...choiceOptions);
  return start;
}

function readSeveralSetting(state: ReaderState, setting: ModelSetting, item: ItemModel) {
  item.kind = KIND_NUMBER.SEVERAL;
  item.maximum = setting.maximum;
  item.initial = setting.initial;
  item.pick = setting;
  item.target = setting.pick;
  state.severals.set(setting.pick, { item });
}
