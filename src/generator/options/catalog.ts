import {
  DEFAULT_SAVED_MILLISECONDS,
  MAXIMUM_SAVED_MILLISECONDS,
  MINIMUM_SAVED_MILLISECONDS,
} from "../menu/limits.ts";
import { TEXT_SIZES } from "../menu/model.ts";
import type { Path, Problem } from "../menu/problem.ts";
import { OLED_HEIGHT, OLED_WIDTH } from "../../simulator/display/oled.ts";

type Level = "menu" | "screen" | "item";
export type Value = boolean | number | string;

const ANCHORS = [
  "topLeft",
  "top",
  "topRight",
  "left",
  "center",
  "right",
  "bottomLeft",
  "bottom",
  "bottomRight",
] as const;
const ALIGNMENTS = ["left", "center", "right"] as const;
export const TITLE_POSITIONS = ["top", "bottom", "left", "right", "hidden"] as const;
const SCROLLBAR_SIDES = ["left", "right"] as const;
const SCROLLBAR_STYLES = ["bar", "thumb", "arrows", "dots", "count"] as const;
const DIALOG_STARTS = ["yes", "no"] as const;
const DIALOG_LAYOUTS = ["box", "screen", "framedScreen"] as const;
const HINT_LINES = ["none", "above", "below"] as const;
const BACK_STYLES = ["none", "arrow", "text", "arrowAndText"] as const;
const BACK_POSITIONS = ["titleBar", "topLeft", "bottomLeft", "bottomRight"] as const;
const LEGEND_ALIGNMENTS = [...ALIGNMENTS, "split"] as const;
const ANSWER_LAYOUTS = ["sideBySide", "stacked"] as const;
export const BOX_STYLES = ["plain", "border", "filled"] as const;
const PROGRESS_STYLES = ["line", "row", "screen", "frame"] as const;
const PAGED_HEADERS = ["twoCells", "oneCell", "none"] as const;
const PAGED_HEADER_FRAMES = ["box", "line"] as const;
const PAGED_SLIDERS = ["ticks", "line", "bar", "none"] as const;
export const SWITCH_LOOKS = ["words", "checkbox", "toggle", "dot"] as const;
export const SLIDER_LOOKS = ["fill", "handle", "ticks", "segments"] as const;
export const RADIO_MARKS = ["dot", "filled", "check", "highlight"] as const;
export const SELECTOR_LOOKS = ["neighbors", "arrows", "both"] as const;
const SELECTOR_FRAMES = ["none", "line", "box"] as const;
const CAROUSEL_LOOKS = ["icon", "name"] as const;
export const TAB_LOOKS = ["arrows", "underline", "filled", "boxed", "dots"] as const;
const TAB_POSITIONS = ["top", "bottom"] as const;
const BUILD_ONLY: readonly string[] = ["highlight.padding", "tabs.position"];
const STICK_STYLES = ["dot", "numbers"] as const;
const TRIGGER_STYLES = ["bar", "number", "both"] as const;
const PLOT_STYLES = ["line", "bars"] as const;
export const MORE_ARROWS_POSITIONS = ["right", "bottom", "bottomLeft", "bottomRight"] as const;
const BUTTONS = [
  "UP",
  "DOWN",
  "LEFT",
  "RIGHT",
  "CROSS",
  "CIRCLE",
  "SQUARE",
  "TRIANGLE",
  "L1",
  "R1",
  "L2",
  "R2",
  "L3",
  "R3",
  "OPTIONS",
  "SHARE",
  "TOUCH",
] as const;
const MODIFIERS = ["none", ...BUTTONS] as const;
export const FIRES = ["press", "release", "hold", "doubleTap"] as const;
export const BLOCKS = ["all", "menu", "none"] as const;
export const CONTROL_ACTIONS = [
  "open",
  "close",
  "back",
  "select",
  "up",
  "down",
  "valueLeft",
  "valueRight",
  "pageLeft",
  "pageRight",
  "reset",
] as const;
export type ControlAction = (typeof CONTROL_ACTIONS)[number];
const CONTROL_DEFAULTS: Record<ControlAction, { button: string; with: string }> = {
  open: { button: "OPTIONS", with: "L2" },
  close: { button: "OPTIONS", with: "none" },
  back: { button: "CIRCLE", with: "none" },
  select: { button: "CROSS", with: "none" },
  up: { button: "UP", with: "none" },
  down: { button: "DOWN", with: "none" },
  valueLeft: { button: "LEFT", with: "none" },
  valueRight: { button: "RIGHT", with: "none" },
  pageLeft: { button: "L1", with: "none" },
  pageRight: { button: "R1", with: "none" },
  reset: { button: "SQUARE", with: "none" },
};

interface OptionBase {
  readonly part: PartName;
  readonly property: string;
  readonly levels: readonly Level[];
  readonly isInherited: boolean;
  readonly isTable: boolean;
}

type OptionTypeFields =
  | { type: "bool"; default: boolean }
  | { type: "enum"; values: readonly string[]; default: string }
  | { type: "int"; minimum: number; maximum: number; default: number };

export type OptionDefinition = OptionBase & OptionTypeFields;

const PARTS = [
  { name: "screen", level: "screen", parent: null },
  { name: "title", level: "screen", parent: "screen" },
  { name: "list", level: "screen", parent: "screen" },
  { name: "scrollbar", level: "screen", parent: "screen" },
  { name: "hint", level: "item", parent: "screen" },
  { name: "legend", level: "screen", parent: "screen" },
  { name: "back", level: "screen", parent: "screen" },
  { name: "row", level: "item", parent: "list" },
  { name: "highlight", level: "item", parent: "row" },
  { name: "label", level: "item", parent: "row" },
  { name: "value", level: "item", parent: "row" },
  { name: "big", level: "item", parent: null },
  { name: "arrows", level: "item", parent: "row" },
  { name: "dialog", level: "screen", parent: "screen" },
  { name: "question", level: "screen", parent: "dialog" },
  { name: "answer", level: "screen", parent: "dialog" },
  { name: "picked", level: "screen", parent: "answer" },
  { name: "message", level: "screen", parent: "screen" },
  { name: "progress", level: "item", parent: "row" },
  { name: "text", level: "screen", parent: "screen" },
  { name: "page", level: "screen", parent: "screen" },
  { name: "heading", level: "screen", parent: "page" },
  { name: "dots", level: "screen", parent: "screen" },
  { name: "pager", level: "screen", parent: "screen" },
  { name: "tabs", level: "screen", parent: "title" },
  { name: "picture", level: "screen", parent: "screen" },
  { name: "splash", level: "screen", parent: "screen" },
  { name: "welcome", level: "screen", parent: "screen" },
  { name: "welcomeTitle", level: "screen", parent: "welcome" },
  { name: "welcomeFooter", level: "screen", parent: "welcome" },
  { name: "sticks", level: "screen", parent: "screen" },
  { name: "triggers", level: "screen", parent: "screen" },
  { name: "buttons", level: "screen", parent: "screen" },
  { name: "status", level: "screen", parent: "screen" },
  { name: "plot", level: "screen", parent: "screen" },
  { name: "reading", level: "screen", parent: "screen" },
  { name: "cells", level: "screen", parent: "screen" },
  { name: "caption", level: "screen", parent: "screen" },
  { name: "rows", level: "screen", parent: "screen" },
  { name: "header", level: "screen", parent: "screen" },
  { name: "tiles", level: "screen", parent: "screen" },
  { name: "labels", level: "screen", parent: "tiles" },
  { name: "more", level: "screen", parent: "screen" },
  { name: "paged", level: "screen", parent: "screen" },
  { name: "selector", level: "screen", parent: "screen" },
  { name: "carousel", level: "screen", parent: "screen" },
  { name: "controls", level: "screen", parent: null },
] as const;

export type PartName = (typeof PARTS)[number]["name"];
export const PART_NAMES: readonly PartName[] = PARTS.map((part) => part.name);
function findPart(name: PartName) {
  for (const part of PARTS) if (part.name === name) return part;
  throw new Error(`Unknown part ${name}`);
}
const readPartLevel = (name: PartName) => findPart(name).level;
const readParent = (name: PartName): PartName | null => findPart(name).parent;

type Overrides = Partial<Record<string, Value>>;

const DEFAULT_PART_OVERRIDES: Record<PartName, Overrides> = {
  screen: { anchor: "topLeft" },
  title: { anchor: "top", align: "center", padding: 1 },
  list: { anchor: "topLeft" },
  scrollbar: { anchor: "topLeft", padding: 2 },
  hint: { anchor: "bottom", align: "left", padding: 1, shown: false },
  legend: { anchor: "bottom", align: "split", padding: 1, shown: false },
  back: { padding: 1 },
  row: { anchor: "topLeft", padding: 1 },
  highlight: { anchor: "center", invert: true },
  label: { anchor: "left", align: "left", padding: 2 },
  value: { anchor: "right", align: "right", padding: 2 },
  big: { anchor: "right", align: "right", fontSize: "large" },
  arrows: { anchor: "center", shown: false },
  dialog: { anchor: "center", border: 1, padding: 1 },
  question: { anchor: "top", align: "center", padding: 1, spacing: 1 },
  answer: { anchor: "bottom", align: "center", border: 1, padding: 1, spacing: 8, width: 40 },
  picked: { anchor: "center" },
  message: { anchor: "bottom", align: "center", padding: 1 },
  progress: { anchor: "bottom", height: 2, invert: true },
  text: { padding: 2 },
  page: { padding: 1 },
  heading: { anchor: "top", spacing: 1 },
  dots: { anchor: "bottom", width: 3, spacing: 3 },
  pager: { anchor: "bottom", padding: 0 },
  tabs: { anchor: "center", padding: 1 },
  picture: { anchor: "center" },
  splash: { anchor: "center", align: "center" },
  welcome: { anchor: "center", align: "center" },
  welcomeTitle: { align: "center", invert: true, padding: 1, spacing: 2 },
  welcomeFooter: { align: "center", invert: true, padding: 1 },
  sticks: { anchor: "left", width: 24, spacing: 8, border: 1, padding: 1 },
  triggers: { anchor: "right", width: 40, height: 4, spacing: 2 },
  buttons: { anchor: "bottom", width: 6, spacing: 2, shown: false },
  status: { anchor: "top", align: "center", invert: true, padding: 1, spacing: 2 },
  plot: { anchor: "bottom", border: 1, padding: 1 },
  reading: { anchor: "topLeft", spacing: 1 },
  cells: { anchor: "center", padding: 2, spacing: 2 },
  caption: { anchor: "bottom", align: "center", spacing: 1 },
  rows: { padding: 2, spacing: 1 },
  header: { border: 1, spacing: 2 },
  tiles: { border: 1, padding: 1, spacing: 2, align: "center" },
  labels: { align: "center" },
  more: { shown: false, spacing: 1 },
  paged: { border: 1, fontSize: "large" },
  selector: { fontSize: "large", align: "center", padding: 1 },
  carousel: { fontSize: "large", padding: 1 },
  controls: {},
};

export const NOT_OFFERED: Readonly<Partial<Record<PartName, readonly string[]>>> = {
  back: ["shown", "anchor", "width", "height", "align", "spacing"],
  highlight: ["align", "fontSize"],
  answer: ["invert"],
  picked: ["align", "fontSize", "invert", "padding"],
  message: ["invert"],
  progress: ["fontSize"],
  dots: ["align", "border", "fontSize", "height", "padding"],
  pager: ["align"],
  tabs: ["align", "border", "height", "spacing", "width"],
  picture: ["align", "fontSize", "height", "width"],
  splash: [],
  welcome: [],
  welcomeTitle: ["anchor", "height", "width", "x"],
  welcomeFooter: ["anchor", "height", "spacing", "width", "x"],
  sticks: ["align"],
  triggers: ["align"],
  buttons: ["align", "border", "fontSize", "height"],
  status: [],
  plot: ["align", "fontSize"],
  reading: ["align", "border", "height", "padding", "width"],
  cells: ["align", "fontSize"],
  caption: [],
  rows: ["align", "anchor", "height", "invert", "shown", "width", "x", "y"],
  header: ["align", "anchor", "height", "padding", "width", "x", "y"],
  tiles: ["anchor", "height", "shown", "width", "x", "y"],
  labels: ["anchor", "border", "height", "invert", "padding", "width", "x", "y"],
  more: ["anchor", "width", "height", "invert", "align", "border", "padding", "fontSize"],
  paged: ["shown", "anchor", "x", "y", "width", "height", "invert", "align", "padding", "spacing"],
  selector: ["shown", "anchor", "x", "y", "width", "height", "invert", "spacing"],
  carousel: ["shown", "anchor", "x", "y", "width", "height", "invert", "spacing", "align"],
  controls: [
    "shown",
    "anchor",
    "x",
    "y",
    "width",
    "height",
    "invert",
    "align",
    "border",
    "padding",
    "spacing",
    "fontSize",
  ],
};

const INHERIT_ONLY_PARTS: readonly PartName[] = ["screen", "list", "row", "dialog"];

const FLOW_PROPERTIES = new Set(["border", "padding", "spacing", "fontSize", "width", "height"]);
const INHERITED_PROPERTIES = new Set(["fontSize", "align"]);
const PARTS_WITH_OWN_FONT: readonly PartName[] = ["welcomeTitle", "welcomeFooter"];

function listLevels(part: PartName, property: string): Level[] {
  if (part === "controls") return ["menu"];
  const isItemPart = readPartLevel(part) === "item";
  if (!isItemPart) return ["menu", "screen"];
  if (
    FLOW_PROPERTIES.has(property) &&
    (part === "row" || part === "hint" || property === "fontSize")
  )
    return ["menu", "screen"];
  if (part === "hint" && (property === "shown" || property === "line")) return ["menu", "screen"];
  return ["menu", "screen", "item"];
}

type MakeOption = (property: string, rest: OptionTypeFields) => void;

const isFontOwnedByPart = (part: PartName, property: string) =>
  property === "fontSize" && PARTS_WITH_OWN_FONT.includes(part);

const isTableOption = (part: PartName, property: string) =>
  part !== "controls" &&
  !BUILD_ONLY.includes(`${part}.${property}`) &&
  !(INHERITED_PROPERTIES.has(property) && INHERIT_ONLY_PARTS.includes(part));

function makeBackgroundOption(make: MakeOption) {
  make("background", { type: "bool", default: true });
}

function makeControlOptions(make: MakeOption) {
  for (const action of CONTROL_ACTIONS) {
    make(action, { type: "enum", values: BUTTONS, default: CONTROL_DEFAULTS[action].button });
    make(`${action}With`, {
      type: "enum",
      values: MODIFIERS,
      default: CONTROL_DEFAULTS[action].with,
    });
    make(`${action}Fires`, { type: "enum", values: FIRES, default: "press" });
    make(`${action}Hold`, { type: "int", minimum: 100, maximum: 5000, default: 500 });
  }
  make("doubleTap", { type: "int", minimum: 100, maximum: 1000, default: 300 });
  make("repeat", { type: "bool", default: false });
  make("arrowsFlipSwitch", { type: "bool", default: false });
  make("repeatDelay", { type: "int", minimum: 100, maximum: 2000, default: 350 });
  make("repeatEvery", { type: "int", minimum: 20, maximum: 1000, default: 80 });
  make("repeatFastEvery", { type: "int", minimum: 10, maximum: 1000, default: 40 });
  make("repeatFastAfter", { type: "int", minimum: 0, maximum: 10000, default: 1000 });
  make("repeatFastStep", { type: "int", minimum: 1, maximum: 100, default: 4 });
  make("block", { type: "enum", values: BLOCKS, default: "all" });
}

const MAKE_PART_OPTIONS: Readonly<Partial<Record<PartName, (make: MakeOption) => void>>> = {
  title: (make) => {
    make("position", { type: "enum", values: TITLE_POSITIONS, default: "top" });
    make("line", { type: "bool", default: false });
  },
  back: (make) => {
    make("style", { type: "enum", values: BACK_STYLES, default: "none" });
    make("position", { type: "enum", values: BACK_POSITIONS, default: "titleBar" });
  },
  hint: (make) => make("line", { type: "enum", values: HINT_LINES, default: "none" }),
  scrollbar: (make) => {
    make("side", { type: "enum", values: SCROLLBAR_SIDES, default: "right" });
    make("style", { type: "enum", values: SCROLLBAR_STYLES, default: "bar" });
    make("thickness", { type: "int", minimum: 1, maximum: 8, default: 2 });
    make("hideAtEnds", { type: "bool", default: true });
    make("dotCount", { type: "int", minimum: 2, maximum: 12, default: 5 });
  },
  dialog: (make) => {
    makeBackgroundOption(make);
    make("layout", { type: "enum", values: DIALOG_LAYOUTS, default: "box" });
    make("start", { type: "enum", values: DIALOG_STARTS, default: "yes" });
    make("wrap", { type: "bool", default: false });
  },
  answer: (make) => {
    make("layout", { type: "enum", values: ANSWER_LAYOUTS, default: "sideBySide" });
    make("style", { type: "enum", values: BOX_STYLES, default: "border" });
  },
  picked: (make) => make("style", { type: "enum", values: BOX_STYLES, default: "filled" }),
  message: (make) => {
    makeBackgroundOption(make);
    make("style", { type: "enum", values: BOX_STYLES, default: "filled" });
    make("duration", {
      type: "int",
      minimum: MINIMUM_SAVED_MILLISECONDS,
      maximum: MAXIMUM_SAVED_MILLISECONDS,
      default: DEFAULT_SAVED_MILLISECONDS,
    });
  },
  tabs: (make) => {
    make("wrap", { type: "bool", default: true });
    make("look", { type: "enum", values: TAB_LOOKS, default: "arrows" });
    make("position", { type: "enum", values: TAB_POSITIONS, default: "top" });
  },
  paged: (make) => {
    make("header", { type: "enum", values: PAGED_HEADERS, default: "twoCells" });
    make("headerFrame", { type: "enum", values: PAGED_HEADER_FRAMES, default: "box" });
    make("slider", { type: "enum", values: PAGED_SLIDERS, default: "ticks" });
    make("hint", { type: "bool", default: true });
    make("hintLine", { type: "bool", default: true });
  },
  value: (make) => {
    make("switchLook", { type: "enum", values: SWITCH_LOOKS, default: "words" });
    make("sliderLook", { type: "enum", values: SLIDER_LOOKS, default: "fill" });
    make("limits", { type: "bool", default: false });
    make("radioMark", { type: "enum", values: RADIO_MARKS, default: "dot" });
  },
  list: (make) => {
    make("indent", { type: "int", minimum: 0, maximum: 24, default: 8 });
    make("guide", { type: "bool", default: false });
    make("headerLine", { type: "bool", default: true });
  },
  selector: (make) => {
    make("look", { type: "enum", values: SELECTOR_LOOKS, default: "neighbors" });
    make("frame", { type: "enum", values: SELECTOR_FRAMES, default: "none" });
    make("wrap", { type: "bool", default: true });
  },
  carousel: (make) => {
    make("look", { type: "enum", values: CAROUSEL_LOOKS, default: "icon" });
    make("dots", { type: "bool", default: false });
    make("arrows", { type: "bool", default: true });
    make("peek", { type: "bool", default: false });
    make("wrap", { type: "bool", default: true });
  },
  cells: (make) => make("columns", { type: "int", minimum: 0, maximum: 8, default: 0 }),
  tiles: (make) => make("columns", { type: "int", minimum: 1, maximum: 4, default: 2 }),
  more: (make) =>
    make("position", { type: "enum", values: MORE_ARROWS_POSITIONS, default: "right" }),
  plot: (make) => make("style", { type: "enum", values: PLOT_STYLES, default: "line" }),
  sticks: (make) => make("style", { type: "enum", values: STICK_STYLES, default: "dot" }),
  triggers: (make) => {
    make("style", { type: "enum", values: TRIGGER_STYLES, default: "bar" });
    make("labels", { type: "bool", default: true });
  },
  progress: (make) => {
    make("style", { type: "enum", values: PROGRESS_STYLES, default: "line" });
    make("duration", { type: "int", minimum: 300, maximum: 5000, default: 1000 });
  },
  controls: makeControlOptions,
};

function makeSharedOptions(part: PartName, make: MakeOption, override: Overrides) {
  const readBooleanFallback = (property: string, value: boolean): boolean => {
    const given = override[property];
    return typeof given === "boolean" ? given : value;
  };
  const readNumberFallback = (property: string, value: number): number => {
    const given = override[property];
    return typeof given === "number" ? given : value;
  };
  const readStringFallback = (property: string, value: string): string => {
    const given = override[property];
    return typeof given === "string" ? given : value;
  };
  make("shown", { type: "bool", default: readBooleanFallback("shown", true) });
  make("anchor", {
    type: "enum",
    values: ANCHORS,
    default: readStringFallback("anchor", "topLeft"),
  });
  make("x", { type: "int", minimum: 1 - OLED_WIDTH, maximum: OLED_WIDTH - 1, default: 0 });
  make("y", { type: "int", minimum: 1 - OLED_HEIGHT, maximum: OLED_HEIGHT - 1, default: 0 });
  make("width", {
    type: "int",
    minimum: 0,
    maximum: OLED_WIDTH,
    default: readNumberFallback("width", 0),
  });
  make("height", {
    type: "int",
    minimum: 0,
    maximum: OLED_HEIGHT,
    default: readNumberFallback("height", 0),
  });
  make("invert", { type: "bool", default: readBooleanFallback("invert", false) });
  make("align", {
    type: "enum",
    values: part === "legend" ? LEGEND_ALIGNMENTS : ALIGNMENTS,
    default: readStringFallback("align", "left"),
  });
  make("border", { type: "int", minimum: 0, maximum: 3, default: readNumberFallback("border", 0) });
  make("padding", {
    type: "int",
    minimum: 0,
    maximum: 8,
    default: readNumberFallback("padding", 0),
  });
  make("spacing", {
    type: "int",
    minimum: 0,
    maximum: 8,
    default: readNumberFallback("spacing", 0),
  });
  make("fontSize", {
    type: "enum",
    values: TEXT_SIZES,
    default: readStringFallback("fontSize", "small"),
  });
}

function buildOptions(): OptionDefinition[] {
  const list: OptionDefinition[] = [];
  for (const { name: part } of PARTS) {
    const skipped = NOT_OFFERED[part] ?? [];
    const make: MakeOption = (property, rest) => {
      if (skipped.includes(property)) return;
      list.push({
        part,
        property,
        levels: listLevels(part, property),
        isInherited: INHERITED_PROPERTIES.has(property) && !isFontOwnedByPart(part, property),
        isTable: isTableOption(part, property),
        ...rest,
      });
    };
    makeSharedOptions(part, make, DEFAULT_PART_OVERRIDES[part]);
    MAKE_PART_OPTIONS[part]?.(make);
  }
  return list;
}

export const OPTIONS: readonly OptionDefinition[] = buildOptions();

export function findOption(part: string, property: string): OptionDefinition | undefined {
  return OPTIONS.find((definition) => definition.part === part && definition.property === property);
}

export type Look = { [part: string]: { [property: string]: Value } };

const hasItemLevel = (definition: OptionDefinition) => definition.levels.includes("item");
const readTableLevel = (definition: OptionDefinition): "screen" | "item" =>
  hasItemLevel(definition) ? "item" : "screen";

export const convertToConstantCase = (text: string) =>
  text.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase();
const buildPartSymbol = (part: string) =>
  part === "more" ? "MORE_ARROWS" : convertToConstantCase(part);
const BOOLEAN_PROPERTY_SYMBOLS: Readonly<Record<string, string>> = {
  shown: "IS_SHOWN",
  invert: "IS_INVERTED",
  line: "HAS_LINE",
  wrap: "SHOULD_WRAP",
};
const buildPropertySymbol = (definition: OptionDefinition) =>
  (definition.type === "bool" ? BOOLEAN_PROPERTY_SYMBOLS[definition.property] : undefined) ??
  convertToConstantCase(definition.property);
const buildSymbol = (definition: OptionDefinition) =>
  `${buildPartSymbol(definition.part)}_${buildPropertySymbol(definition)}`;
export const SCREEN_TABLE_PREFIX = "SCREENS_";
const ITEM_TABLE_PREFIX = "ITEMS_";
export function buildTableName(definition: OptionDefinition): string {
  if (definition.part === "screen")
    return `${SCREEN_TABLE_PREFIX}FRAME_${buildPropertySymbol(definition)}`;
  const prefix = readTableLevel(definition) === "item" ? ITEM_TABLE_PREFIX : SCREEN_TABLE_PREFIX;
  return prefix + buildSymbol(definition);
}
export const buildEnumName = (definition: OptionDefinition, value: string) =>
  `${buildSymbol(definition)}_${convertToConstantCase(value)}`;

function encodeValue(definition: OptionDefinition, value: Value): number {
  if (definition.type === "bool") return value ? 1 : 0;
  if (definition.type === "enum")
    return typeof value === "string" ? definition.values.indexOf(value) : -1;
  return value as number;
}

const LEVEL_NAMES: Record<Level, string> = {
  menu: "the menu",
  screen: "a screen",
  item: "an item",
};

const listAlternatives = (words: readonly string[]): string =>
  new Intl.ListFormat("en-GB", { type: "disjunction" }).format(words);

export function validateLook(look: Look | undefined, level: Level, where: Path): Problem[] {
  const problems: Problem[] = [];
  for (const [part, properties] of Object.entries(look ?? {})) {
    if (!PART_NAMES.some((name) => name === part)) {
      problems.push({
        path: [...where, part],
        message: `There's no part called "${part}". Pick another part.`,
      });
      continue;
    }
    for (const [property, value] of Object.entries(properties)) {
      const path = [...where, part, property];
      const definition = findOption(part, property);
      if (!definition) {
        problems.push({
          path,
          message: `There's no option called "${property}" for ${part}. Pick another option.`,
        });
        continue;
      }
      if (!definition.levels.includes(level)) {
        problems.push({
          path,
          message: `This option can't be set on ${LEVEL_NAMES[level]}. Set it on ${listAlternatives(definition.levels.map((allowed) => LEVEL_NAMES[allowed]))}.`,
        });
        continue;
      }
      if (definition.type === "bool" && typeof value !== "boolean")
        problems.push({ path, message: "Use true or false." });
      if (definition.type === "enum" && !definition.values.some((allowed) => allowed === value))
        problems.push({
          path,
          message: `Use ${listAlternatives(definition.values.map((allowed) => `"${allowed}"`))}.`,
        });
      if (
        definition.type === "int" &&
        (typeof value !== "number" ||
          !Number.isInteger(value) ||
          value < definition.minimum ||
          value > definition.maximum)
      ) {
        problems.push({
          path,
          message: `Use a whole number from ${definition.minimum} to ${definition.maximum}.`,
        });
      }
    }
  }
  return problems;
}

function pickValue(looks: (Look | undefined)[], part: string, property: string): Value | undefined {
  let found: Value | undefined;
  for (const look of looks)
    if (look?.[part]?.[property] !== undefined) found = look[part][property];
  return found;
}

function resolveValue(definition: OptionDefinition, chain: (Look | undefined)[]): Value {
  const own = pickValue(chain, definition.part, definition.property);
  if (own !== undefined) return own;
  if (definition.isInherited) {
    for (let parent = readParent(definition.part); parent; parent = readParent(parent)) {
      const inherited = pickValue(chain, parent, definition.property);
      if (inherited !== undefined) return inherited;
    }
  }
  return definition.default;
}

export function findLookValue(part: string, property: string, chain: (Look | undefined)[]): Value {
  const definition = findOption(part, property);
  if (definition === undefined) throw new Error(`Unknown option ${part}.${property}`);
  return resolveValue(definition, chain);
}

export function resolveLook(
  level: "screen" | "item",
  chain: (Look | undefined)[],
): Map<OptionDefinition, number> {
  const resolved = new Map<OptionDefinition, number>();
  for (const definition of OPTIONS.filter(
    (candidate) => candidate.isTable && readTableLevel(candidate) === level,
  )) {
    resolved.set(definition, encodeValue(definition, resolveValue(definition, chain)));
  }
  return resolved;
}

export function buildOptionsJson(): string {
  const entries = OPTIONS.map((definition) => ({
    part: definition.part,
    property: definition.property,
    type: definition.type,
    ...(definition.type === "enum" ? { values: definition.values } : {}),
    ...(definition.type === "int"
      ? { minimum: definition.minimum, maximum: definition.maximum }
      : {}),
    default: definition.default,
    levels: definition.levels,
    inherits: definition.isInherited,
    table: definition.isTable,
  }));
  return JSON.stringify({ parts: PARTS, options: entries }, null, 2) + "\n";
}
