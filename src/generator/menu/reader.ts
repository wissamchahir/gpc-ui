import { NO_CONDITION } from "./row/condition.ts";
import { checkTextLength } from "./validation/text-length.ts";
import { hasConstant } from "../../simulator/device/constants.ts";
import type { Panel } from "../panel/read.ts";
import type { Words } from "../words/read.ts";
import type { ParsedMenuFile } from "./schema/file.ts";
import type { DashboardFile } from "../dashboard/schema.ts";
import type { Item } from "./schema/items.ts";
import type { TableFile } from "../table/schema.ts";
import type { Then, ThenFile } from "./schema/then.ts";
import type { ListStyle } from "./schema/style.ts";
import type { FontCell } from "./measure/geometry.ts";
import { LINE_CHARACTERS } from "./limits.ts";
import type {
  ActionList,
  Controller,
  Finish,
  Graph,
  Icon,
  Info,
  Menu,
  PageEntry,
  Picture,
  Profiles,
  Row,
  Screen,
  ParsedScreenKind,
  Setting,
} from "./model.ts";
import { checkText } from "./measure/text.ts";
import { SETTING_ID_MESSAGE } from "./schema/require/setting-id.ts";
import type { Overflow, Path } from "./problem.ts";

export const SCREEN_NAME_PREFIX = "SCREEN_";
const ACTION_NAME_PREFIX = "ACTION_";
const RESERVED_ID_PATTERN = /^(action|message|screen|toast)_/;

function buildScreenName(id: string): string {
  return `${SCREEN_NAME_PREFIX}${id.toUpperCase()}`;
}

export function buildActionName(id: string): string {
  return `${ACTION_NAME_PREFIX}${id.toUpperCase()}`;
}

export interface ScreenSlot {
  index: number;
  screen: Screen;
}

export type Say = (text: string) => string;

export type ReportProblem = (where: Path, message: string, overflow?: Overflow) => void;

interface OnlyReference {
  row: Row;
  kind: string;
  where: Path;
  follows: Row[];
  onlyHelp?: string | undefined;
}

interface PendingPanel {
  item: TableFile | DashboardFile;
  slot: ScreenSlot;
  where: Path;
}

interface PendingAction {
  target: { action: number };
  id: string;
  where: Path;
}

interface WhenReference {
  row: Row;
  id: string;
  isInverted: boolean;
  where: Path;
  whenHelp?: string | undefined;
  follows?: Row[];
}

interface ProfileEdit {
  screen: Screen;
  id: string;
  where: Path;
}

export interface Reader {
  file: ParsedMenuFile;
  reportProblem: ReportProblem;
  say: Say;
  controller: Controller;
  words: Words;
  hasHints: boolean;
  style: ListStyle;
  cell: FontCell;
  rowStep: number;
  profiles: Profiles | null;
  readonly content: {
    screens: Screen[];
    pages: PageEntry[];
    settings: Setting[];
    infos: Info[];
    pictures: Picture[];
    graphs: Graph[];
    icons: Icon[];
    screenIds: Menu["screenIds"];
    editorScreens: Menu["editorScreens"];
    actions: ActionList;
    finishes: Finish[];
    panels: Panel[];
    symbols: string[];
  };
  readonly references: {
    onlys: OnlyReference[];
    pendingPanels: PendingPanel[];
    pendingActions: PendingAction[];
    whens: WhenReference[];
    ids: Set<string>;
    aliases: Map<string, number>;
    profileEdits: ProfileEdit[];
  };
  readonly counts: {
    foldCount: number;
    foldStart: number;
    profileRows: number;
  };
}

export interface ResolvedReader extends Omit<Reader, "references"> {
  readonly references: Pick<Reader["references"], "ids" | "aliases" | "onlys">;
}

type SettingLookup = {
  readonly content: Pick<Reader["content"], "settings">;
  readonly references: Pick<Reader["references"], "aliases">;
};

export type ItemOf<Key extends string> = Extract<Item, Record<Key, unknown>>;

export function readThen(given: ThenFile | undefined, fallback: Then): Then {
  if (given === undefined) return fallback;
  return given === "main" ? "home" : given;
}

export function reserveScreen(
  reader: Reader,
  title: string,
  path: Path,
  kind: ParsedScreenKind = "list",
): ScreenSlot {
  const {
    say,
    content: { screens },
  } = reader;
  const screen: Screen = {
    path,
    title: say(title),
    kind,
    rows: [],
    lines: [],
    lineKinds: [],
    isRolling: false,
    rollMilliseconds: 0,
    page: -1,
    argument: 0,
    isNumbered: false,
    steps: [],
    hasSymbols: false,
    columns: 1,
    lineX: [],
    grid: null,
  };
  screens.push(screen);
  return { index: screens.length - 1, screen };
}

export function readScreenTitle(item: { title?: string | undefined }, label: string): string {
  return item.title ?? label.toUpperCase();
}

export function addReservedScreen(
  reader: Reader,
  title: string,
  kind: ParsedScreenKind,
  where: Path,
): ScreenSlot {
  const { reportProblem } = reader;
  const slot = reserveScreen(reader, title, where, kind);
  checkText(title, [...where, "title"], reportProblem);
  checkTextLength(title, [...where, "title"], LINE_CHARACTERS, reportProblem);
  return slot;
}

export function claimId(
  reader: Pick<ResolvedReader, "reportProblem" | "references">,
  key: string,
  where: Path,
): void {
  const {
    reportProblem,
    references: { ids },
  } = reader;
  if (ids.has(key)) reportProblem(where, `"${key}" is already used. Pick another name.`);
  ids.add(key);
}

export function checkId(
  reader: Reader,
  id: string | undefined,
  where: Path,
  also: string[] = [],
): string {
  const {
    reportProblem,
    references: { ids },
  } = reader;
  const idPath = [...where, "id"];
  if (id === undefined) {
    reportProblem(idPath, SETTING_ID_MESSAGE);
    return `bad_${ids.size}`;
  }
  const key = id.toLowerCase();
  if (hasConstant(key.toUpperCase()))
    reportProblem(idPath, `"${id}" is a name the Zen already uses. Pick another name.`);
  else if (RESERVED_ID_PATTERN.test(key))
    reportProblem(
      idPath,
      `Names starting with "action_", "message_", "screen_" or "toast_" are kept for the menu. Pick another name.`,
    );
  claimId(reader, key, idPath);
  for (const extra of also) claimId(reader, `${key}${extra}`, idPath);
  return key;
}

export function findScreenById(
  screenIds: Reader["content"]["screenIds"],
  id: string,
): Reader["content"]["screenIds"][number] | undefined {
  const name = buildScreenName(id);
  return screenIds.find((entry) => entry.name === name);
}

export function nameScreen(
  reader: Reader,
  given: string | undefined,
  screen: number,
  where: Path,
): void {
  const {
    reportProblem,
    content: { screenIds },
  } = reader;
  if (given === undefined) return;
  if (findScreenById(screenIds, given) !== undefined)
    reportProblem(
      [...where, "id"],
      `There's already a screen named "${given}". Pick another name.`,
    );
  screenIds.push({ name: buildScreenName(given), screen });
}

export function createRow(
  reader: Reader,
  row: { label: string; kind: Row["kind"]; argument: number; source: Path },
): Row {
  const { say } = reader;
  const { label, kind, argument, source } = row;
  return {
    source,
    label: say(label),
    symbol: -1,
    kind,
    argument,
    when: NO_CONDITION,
    help: null,
    why: null,
    edit: 0,
    icon: -1,
  };
}

export function addSpaceRows(reader: Reader, screen: Screen, span: number, source: Path): void {
  for (let spaceRow = 1; spaceRow < span; spaceRow++)
    screen.rows.push(createRow(reader, { label: " ", kind: "space", argument: 0, source }));
}

export function createSetting(
  reader: Pick<Reader, "say">,
  made: Pick<Setting, "id" | "label" | "style" | "minimum" | "maximum" | "initial"> &
    Partial<Setting>,
): Setting {
  const { say } = reader;
  return {
    name: "",
    step: 1,
    isStepGiven: false,
    options: [],
    decimals: 0,
    unit: "",
    pick: -1,
    gap: 0,
    isHidden: false,
    hasSegments: false,
    shouldWrap: false,
    ...made,
    label: say(made.label),
  };
}

export function findSetting(reader: SettingLookup, id: string): number {
  const {
    content: { settings },
    references: { aliases },
  } = reader;
  const named = settings.findIndex((setting) => setting.id === id && !setting.isHidden);
  return named >= 0 ? named : (aliases.get(id) ?? -1);
}
