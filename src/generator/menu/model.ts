import type { Device } from "./controls/device.ts";
import type { Path } from "./problem.ts";
import type { Panel } from "../panel/read.ts";
import type { Words } from "../words/read.ts";
import type { ControlRole } from "./schema/controls.ts";
import type { ListStyle } from "./schema/style.ts";
import type { BarPlace, DialogButtons, HoldLook, SpinnerCorner } from "./schema/file.ts";
import type { FullAnchor } from "./schema/full-look.ts";
import type { SavedShow, SavedThen } from "../saved/schema.ts";
import type { Then } from "./schema/then.ts";
import type { ToastLook } from "../toast/schema.ts";

export const CONTROLLERS = ["playstation", "xbox", "auto"] as const;
export type Controller = (typeof CONTROLLERS)[number];
type SettingStyle = "number" | "bar" | "switch" | "choice" | "several" | "range" | "profile";
export type ParsedScreenKind =
  | "list"
  | "text"
  | "gauge"
  | "grid"
  | "paged"
  | "selector"
  | "carousel"
  | "progress"
  | "spinner"
  | "digits"
  | "name"
  | "copy"
  | "profiles"
  | "steps"
  | "result"
  | "panel"
  | "picture"
  | "graph";
export type HighlightLook = ListStyle["look"];
export const TEXT_SIZES = ["small", "medium", "large"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export interface Screen {
  path: Path;
  title: string;
  kind: ParsedScreenKind;
  rows: Row[];
  lines: string[];
  page: number;
  argument: number;
  isNumbered: boolean;
  lineKinds: TextLine[];
  isRolling: boolean;
  rollMilliseconds: number;
  steps: StepPage[];
  hasSymbols: boolean;
  columns: number;
  lineX: number[];
  grid: GridLayout | null;
}

interface GridLayout {
  columns: number;
  gap: number;
  align: "left" | "center" | "right";
  room: number;
}

interface StepPage {
  title: string;
  lines: string[];
}

export interface Finish {
  action: number;
  icon: number;
}

export interface FullLook {
  anchor: FullAnchor;
  hasFrame: boolean;
  font: TextSize;
  icon: number;
}

export interface Saved {
  show: SavedShow;
  text: string;
  milliseconds: number;
  then: SavedThen;
  isSavedOnProfile: boolean;
  full: FullLook | null;
}

export interface TextLine {
  kind: "plain" | "heading" | "lit" | "row";
  value: number;
  box: number;
}

type RowKind =
  | "open"
  | "setting"
  | "action"
  | "hold"
  | "pick"
  | "header"
  | "info"
  | "profile"
  | "choose"
  | "fold"
  | "option"
  | "space";

export interface Row {
  source: Path;
  label: string;
  symbol: number;
  kind: RowKind;
  argument: number;
  when: number;
  help: string | null;
  why: string | null;
  edit: number;
  icon: number;
}

export interface Setting {
  id: string;
  name: string;
  label: string;
  style: SettingStyle;
  minimum: number;
  maximum: number;
  initial: number;
  step: number;
  isStepGiven: boolean;
  options: string[];
  decimals: number;
  unit: string;
  pick: number;
  gap: number;
  isHidden: boolean;
  hasSegments: boolean;
  shouldWrap: boolean;
  span?: number;
}

export interface Info {
  label: string;
  variable: string;
  style: "number" | "bar" | "switch";
  minimum: number;
  maximum: number;
  unit: string;
  low: number | null;
  high: number | null;
  big: BigInfo | null;
}

export interface BigInfo {
  font: "medium" | "large";
  span: number;
}

export interface Picture {
  source: string[];
  isInverted: boolean;
  place: "titled" | "full" | "text";
  where: Path;
}

export interface Graph {
  variable: string;
  minimum: number;
  maximum: number;
  samples: number;
  everyMilliseconds: number;
  unit: string;
  screen: number;
  info: number;
}

type IconRows = [string, ...string[]];

export interface Icon {
  rows: IconRows;
}

export interface Profiles {
  count: number;
  names: string[];
  canRename: boolean;
  after: Then;
  afterCopy: Then;
  afterRename: Then;
  hasPopup: boolean;
}

export type ActionList = [Action, Action, ...Action[]];

export interface Action {
  name: string;
  confirm: string | null;
  then: Then;
}

export interface PageEntry {
  screen: number;
  first: number;
  last: number;
}

export type OpenPath = { screen: number; cursor: number }[];

export interface Menu {
  name: string;
  controller: Controller;
  open: string;
  hasHints: boolean;
  hasRowOptions: boolean;
  fastStep: number;
  look: HighlightLook;
  style: ListStyle;
  controls: Record<ControlRole, string>;
  screenSaver: { afterMilliseconds: number; show: number; text: string } | null;
  closeMilliseconds: number;
  code: string | undefined;
  status: {
    show: number[];
    sleepMilliseconds: number;
    layout: "rows" | "big";
    title: "name" | "profile";
    isBoxed: boolean;
    isLive: boolean;
    dashboard: number | null;
    hint: string | null;
    divider: "line" | "none" | null;
    wakeOn: "menu" | "button";
  } | null;
  words: Words;
  splash: {
    pixels: string[] | null;
    text: string | null;
    milliseconds: number;
    isInverted: boolean;
    font: TextSize;
  } | null;
  welcome: {
    title: string;
    lines: string[];
    footer: string | null;
    once: number;
    milliseconds: number;
    look: "card" | "plain";
    font: TextSize;
    titleFont: TextSize;
  } | null;
  openAt: "home" | "last" | { screen: number; path: OpenPath };
  shouldRememberCursor: boolean;
  backAtHome: "close" | "stay";
  shouldCloseAfterSaves: boolean;
  hasPageJump: boolean;
  afterPick: Then;
  afterDigits: Then;
  confirmStart: "yes" | "no";
  dialog: "box" | "screen";
  shouldWrapDialog: boolean;
  dialogButtons: DialogButtons;
  toast: ToastLook;
  toastFull: FullLook | null;
  saved: Saved;
  bar: BarPlace;
  spinnerCorner: SpinnerCorner;
  holdLook: HoldLook;
  folds: { count: number; start: number };
  screens: Screen[];
  pages: PageEntry[];
  settings: Setting[];
  infos: Info[];
  pictures: Picture[];
  graphs: Graph[];
  icons: Icon[];
  finishes: Finish[];
  panels: Panel[];
  symbols: string[];
  profiles: Profiles | null;
  editorScreens: { digits: number; name: number; copy: number };
  screenIds: { name: string; screen: number }[];
  actions: ActionList;
  device: Device;
}
