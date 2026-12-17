import { readControls, applyPlayStationNames } from "../controls/read.ts";
import { parseMenuFile } from "../menu/parse.ts";
import { readMenuFile } from "../menu/read.ts";
import { validateLook } from "../options/catalog.ts";
import type { MenuFile } from "../generate/menu-file.ts";
import type { ResolvedMenu, ItemModel } from "./model.ts";
import { KIND_NUMBER, SETTING_KINDS } from "../items/kinds.ts";
import { removeDrawing } from "./remove/drawing.ts";
import { removeIgnoredOptions } from "./remove/ignored-options.ts";
import { walkScreens } from "./walk-screens.ts";
import { findUndrawableScreens } from "../drawing/screens/kinds.ts";
import { MenuError } from "../menu/error.ts";
import { recoverProblems } from "../menu/recover.ts";
import type { Problem } from "../menu/problem.ts";
import { orderItems } from "../drawing/rows/order.ts";
import { readReservedScreen } from "../drawing/screens/reserved.ts";
import { readSave } from "../drawing/saving/read.ts";
import { readScreen } from "../drawing/screens/read.ts";
import type { ReaderState } from "../drawing/state.ts";
import { resolveConditions } from "../drawing/rows/conditions.ts";
import { fitDrawing } from "../fit/drawing.ts";
import { FIRST_CUSTOM_ACTION_INDEX } from "../generate/actions.ts";
import type { HoldLook, ParsedMenuFile } from "../menu/schema/file.ts";
import type { Look } from "../options/catalog.ts";
import { requireOption } from "../drawing/require-option.ts";
import { checkMessageLabels } from "../menu/measure/fit.ts";
import { findItemSlot } from "../items/slots.ts";

const SCREEN_DISAGREEMENT_MESSAGE =
  "the menu reader and the drawing reader disagree on the screens";

function omitSave(value: object): Record<string, unknown> {
  const entries: [string, unknown][] = Object.entries(value);
  return Object.fromEntries(entries.filter(([key]) => key !== "save"));
}

export const readResolvedMenu = (original: MenuFile): ResolvedMenu =>
  recoverProblems(original, resolveMenu);

function resolveMenu(original: MenuFile): ResolvedMenu {
  const problems: Problem[] = [];
  const given = removeIgnoredOptions(original);
  const file = prepareFile(given);
  const parsed = parseMenuFile(omitSave(removeDrawing(file)));
  const menuDefaults = readMenuDefaults(parsed);
  const model = readMenuFile(parsed, true);
  const walked = walkScreens(file, model.editorScreens.digits, menuDefaults);
  const undrawable = findUndrawableScreens(model, walked);
  if (undrawable.length > 0) throw new MenuError(undrawable);
  if (model.screens.length !== walked.length) throw new Error(SCREEN_DISAGREEMENT_MESSAGE);
  problems.push(...validateLook(file.drawing, "menu", ["drawing"]));
  const state: ReaderState = {
    file,
    model,
    problems,
    screens: [],
    grouped: [],
    radioOf: new Map(),
    options: [],
    optionStarts: new Map(),
    severals: new Map(),
    choices: new Map(),
  };
  walked.forEach((walkedScreen, screenIndex) => {
    const screen = model.screens[screenIndex];
    if (screen === undefined) throw new Error(SCREEN_DISAGREEMENT_MESSAGE);
    if (walkedScreen.reserved) readReservedScreen(state, walkedScreen, screenIndex, screen);
    else readScreen(state, walkedScreen, screenIndex, screen);
  });
  const save = readSave(problems, file, model);
  if (model.welcome?.once && save?.hasFreeWord === false) {
    model.welcome = {
      ...model.welcome,
      once: false,
      notes: [
        ...model.welcome.notes,
        {
          path: ["welcome", "once"],
          message:
            "Welcome will show on every start because saved settings use all the available storage.",
        },
      ],
    };
  }
  const items = orderItems(state.screens, state.grouped);
  linkRadioOptions(state.radioOf, items);
  resolveConditions(model, items);
  if (problems.length > 0) throw new MenuError(problems);
  const menu: ResolvedMenu = {
    model,
    screens: state.screens,
    items,
    options: state.options,
    file: given,
    save,
    hidden: model.style.hidden,
    placeholder: model.style.placeholder,
    folds: model.folds,
    actions: model.actions.slice(FIRST_CUSTOM_ACTION_INDEX).map((action) => action.name),
    controls: readControls(
      file.drawing,
      model,
      items.some((item) => item.kind === KIND_NUMBER.BUTTON && item.source["hold"] === true),
    ),
  };
  checkMenuMessageLabels(menu);
  fitDrawing(menu);
  return menu;
}

function prepareFile(original: MenuFile): MenuFile {
  const file: MenuFile = original.drawing?.["controls"]
    ? { ...original, drawing: applyPlayStationNames(original.drawing) }
    : original;
  if (!file.menu || typeof file.menu !== "object")
    throw new MenuError([{ path: [], message: "The menu is missing. Add one." }]);
  return file;
}

const readProgressStyle = (holdLook: HoldLook) => {
  if (holdLook === "fill") return "row";
  return holdLook === "frame" ? "frame" : "line";
};

function readDialogDefaults(file: ParsedMenuFile): Look {
  const look: Look = {};
  if (file.dialog !== undefined)
    look["dialog"] = { layout: file.dialog === "screen" ? "screen" : "box" };
  if (file.confirmStart !== undefined) (look["dialog"] ??= {})["start"] = file.confirmStart;
  if (file.dialogWrap !== undefined) (look["dialog"] ??= {})["wrap"] = file.dialogWrap;
  return look;
}

function readMessageDefaults(file: ParsedMenuFile): Look {
  const toast = typeof file.toast === "object" ? file.toast.look : file.toast;
  if (toast === "top" || toast === "bar")
    return { message: { anchor: toast === "top" ? "top" : "bottom" } };
  if (toast === "center") return { message: { anchor: "center", style: "border" } };
  return {};
}

function readMenuDefaults(file: ParsedMenuFile): Look {
  const look: Look = {};
  if (file.text !== undefined) look["list"] = { fontSize: file.text };
  if (file.title !== undefined) look["title"] = { shown: file.title };
  if (file.values !== undefined) look["value"] = { border: file.values === "boxed" ? 1 : 0 };
  if (file.scrollbar !== undefined)
    look["scrollbar"] = file.scrollbar === "none" ? { shown: false } : { style: file.scrollbar };
  if (file.look !== undefined)
    look["highlight"] = {
      invert: file.look !== "outline",
      border: file.look === "outline" ? 1 : 0,
    };
  Object.assign(look, readDialogDefaults(file));
  if (file.holdLook !== undefined) look["progress"] = { style: readProgressStyle(file.holdLook) };
  return Object.assign(look, readMessageDefaults(file));
}

const RADIO_ROOM = 10;

function linkRadioOptions(radioOf: Map<ItemModel, ItemModel>, items: ItemModel[]) {
  const labelX = requireOption("label", "x");
  for (const [option, choice] of radioOf) {
    option.target = items.indexOf(choice);
    option.look.set(labelX, (option.look.get(labelX) ?? 0) + RADIO_ROOM);
  }
}

function checkMenuMessageLabels({ model, screens, items }: ResolvedMenu) {
  if (!screens.some((screen) => screen.look.get(requireOption("message", "shown")))) return;
  const slots = new Map<number, number>();
  items.forEach((item, index) => {
    if (isSettingKind(item.kind) && item.setting)
      slots.set(findItemSlot(items, index), model.settings.indexOf(item.setting));
  });
  checkMessageLabels(model, slots);
}

const isSettingKind = (kind: number) => SETTING_KINDS.includes(kind);
