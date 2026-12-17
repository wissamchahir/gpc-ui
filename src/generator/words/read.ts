import type { WordsFile } from "../menu/schema/words.ts";
import { HELP_CHARACTERS, LINE_CHARACTERS, PROFILE_NAME_CHARACTERS } from "../menu/limits.ts";
import { describeTooLong, measureOverflow } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";
import type { ReportProblem } from "../menu/reader.ts";

export interface Words {
  yes: string;
  no: string;
  on: string;
  off: string;
  picked: string;
  profile: string;
  hints: {
    open: string;
    flip: string;
    change: string;
    run: string;
    hold: string;
    toggle: string;
    pick: string;
    back: string;
    fold: string;
    unfold: string;
    edit: string;
    done: string;
  };
  steps: { previous: string; next: string; finish: string };
  digits: { keep: string; cancel: string; to: string };
  name: { save: string; back: string; case: string; empty: string };
  popup: { reset: string; cancel: string; rename: string; copy: string };
  titles: { rename: string; copy: string };
  messages: {
    reset: string;
    copied: string;
  };
  whenHelp: { on: string; off: string; value: string };
  onlyHelp: { ps5: string; playstation: string; xbox: string };
}

const LABEL_PLACEHOLDER = "{label}";
const WORDS_KEY = "words";

const DEFAULT_WORDS: Words = {
  yes: "Yes",
  no: "No",
  on: "ON",
  off: "OFF",
  picked: "on",
  profile: "Profile",
  hints: {
    open: "Open",
    flip: "Flip",
    change: "Change",
    run: "Run",
    hold: "Hold",
    toggle: "Toggle",
    pick: "Pick",
    back: "Back",
    fold: "Fold",
    unfold: "Unfold",
    edit: "Edit",
    done: "Done",
  },
  steps: { previous: "Prev", next: "Next", finish: "Done" },
  digits: { keep: "Keep", cancel: "Cancel", to: "to" },
  name: { save: "Save", back: "Back", case: "Aa", empty: "Needs a name" },
  popup: { reset: "Reset to default", cancel: "Cancel", rename: "Rename", copy: "Copy to profile" },
  titles: { rename: "RENAME", copy: "COPY TO" },
  messages: {
    reset: "Reset to defaults",
    copied: "Profile copied",
  },
  whenHelp: {
    on: `Needs ${LABEL_PLACEHOLDER} on`,
    off: `Needs ${LABEL_PLACEHOLDER} off`,
    value: `Needs ${LABEL_PLACEHOLDER}`,
  },
  onlyHelp: {
    ps5: "Needs a PS5 controller",
    playstation: "Needs a PlayStation controller",
    xbox: "Needs an Xbox controller",
  },
};

const SINGLES = ["yes", "no", "on", "off", "picked", "profile"] as const;
type Group = Exclude<keyof Words, (typeof SINGLES)[number]>;
const GROUPS: readonly Group[] = [
  "hints",
  "steps",
  "digits",
  "name",
  "popup",
  "titles",
  "messages",
  "whenHelp",
  "onlyHelp",
];

const CHARACTER_WIDTH = 7;
const BUTTON_CHARACTERS = 7;
const BAR_BUTTON_CHARACTERS = 6;
const SWITCH_CHARACTERS = 9;
const POPUP_CHARACTERS = 16;
const LIMITS: Readonly<Record<string, number>> = {
  yes: BUTTON_CHARACTERS,
  no: BUTTON_CHARACTERS,
  on: SWITCH_CHARACTERS,
  off: SWITCH_CHARACTERS,
  picked: BAR_BUTTON_CHARACTERS,
  profile: PROFILE_NAME_CHARACTERS,
  "hints.back": BAR_BUTTON_CHARACTERS,
  "hints.done": BAR_BUTTON_CHARACTERS,
  "steps.next": BAR_BUTTON_CHARACTERS,
  "steps.finish": BAR_BUTTON_CHARACTERS,
  "digits.cancel": BUTTON_CHARACTERS,
  "digits.to": BAR_BUTTON_CHARACTERS,
  "name.empty": LINE_CHARACTERS,
  "popup.reset": POPUP_CHARACTERS,
  "popup.cancel": POPUP_CHARACTERS,
  "popup.rename": POPUP_CHARACTERS,
  "popup.copy": POPUP_CHARACTERS,
  "titles.rename": LINE_CHARACTERS,
  "titles.copy": LINE_CHARACTERS,
  "messages.reset": LINE_CHARACTERS,
  "messages.copied": LINE_CHARACTERS,
  "whenHelp.on": HELP_CHARACTERS,
  "whenHelp.off": HELP_CHARACTERS,
  "whenHelp.value": HELP_CHARACTERS,
  "onlyHelp.ps5": HELP_CHARACTERS,
  "onlyHelp.playstation": HELP_CHARACTERS,
  "onlyHelp.xbox": HELP_CHARACTERS,
};

const removeLabel = (text: string) => text.replaceAll(LABEL_PLACEHOLDER, "");

export function readWords(
  given: WordsFile | undefined,
  expandText: (text: string) => string,
  checkText: (text: string, where: Path) => void,
  reportProblem: ReportProblem,
): Words {
  const words: Words = structuredClone(DEFAULT_WORDS);
  if (given === undefined) return words;
  const readWord = (value: string | undefined, key: string, where: Path): string | null => {
    if (value === undefined) return null;
    const isTemplated = key.startsWith("whenHelp.");
    if (
      isTemplated &&
      value.includes(LABEL_PLACEHOLDER) &&
      value.split(LABEL_PLACEHOLDER).length > 2
    )
      reportProblem(where, `Use ${LABEL_PLACEHOLDER} once at most.`);
    const expanded = isTemplated
      ? value.split(LABEL_PLACEHOLDER).map(expandText).join(LABEL_PLACEHOLDER)
      : expandText(value);
    const shown = removeLabel(expanded);
    if (isTemplated && shown === "")
      reportProblem(where, `Add some text besides ${LABEL_PLACEHOLDER}.`);
    else checkText(isTemplated ? shown : expanded, where);
    const limit = LIMITS[key];
    if (limit !== undefined && shown.length > limit) {
      reportProblem(
        where,
        `"${expanded}" is ${shown.length} characters, and only ${limit} fit${isTemplated ? ` besides ${LABEL_PLACEHOLDER}` : ""}. Shorten it.`,
        measureOverflow(shown, limit),
      );
    }
    return expanded;
  };
  for (const key of SINGLES) {
    const expanded = readWord(Reflect.get(given, key), key, [WORDS_KEY, key]);
    if (expanded !== null) words[key] = expanded;
  }
  for (const group of GROUPS) {
    const part = Reflect.get(given, group);
    if (part === undefined) continue;
    const target = words[group];
    const replacements: Record<string, string> = {};
    for (const key of Object.keys(target)) {
      const expanded = readWord(Reflect.get(part, key), `${group}.${key}`, [WORDS_KEY, group, key]);
      if (expanded !== null) replacements[key] = expanded;
    }
    Object.assign(target, replacements);
  }
  return words;
}

interface WordPlaces {
  hintsBack: number;
  stepsForward: number;
  digitsBack: number;
  nameBack: number;
  nameCase: number;
  nameGap: number;
}

const NAME_BUTTON_PADDING = 9;
const NAME_BAR_WIDTH = 127;
const DEFAULT_NAME_BACK = 45;
const DEFAULT_NAME_CASE = 91;
const DEFAULT_NAME_GAP = 7;
const BAR_BUTTON_PADDING = 10;
const HINTS_BAR_EDGE = 125;
const STEPS_BAR_EDGE = 126;
const HINT_START = 13;
const HINT_CHANGE_START = 21;
const STEPS_PREVIOUS_START = 12;
const DIGITS_KEEP_START = 13;
const BAR_GAP_ROOM = 3;
const NAME_BUTTON_COUNT = 3;
const NAME_BUTTON_GAP = 4;
const MINIMUM_VALUE_ROOM = 64;
const VALUE_ROOM_CHARACTERS = 5;
const PICKED_COUNT_CHARACTERS = 3;

const pickLongest = (first: string, second: string) =>
  first.length >= second.length ? first : second;
const pickHintsBackWord = (words: Words) => pickLongest(words.hints.back, words.hints.done);
const pickStepsForwardWord = (words: Words) => pickLongest(words.steps.next, words.steps.finish);
const HINT_KEYS = [
  "open",
  "flip",
  "run",
  "hold",
  "toggle",
  "pick",
  "fold",
  "unfold",
  "edit",
] as const;

function measureWordPlaces(words: Words): WordPlaces {
  const measureWidth = (text: string) => text.length * CHARACTER_WIDTH;
  const measureNameButton = (text: string) => NAME_BUTTON_PADDING + measureWidth(text);
  const saveSize = measureNameButton(words.name.save);
  const backSize = measureNameButton(words.name.back);
  const caseSize = measureNameButton(words.name.case);
  const isCustom =
    words.name.save !== DEFAULT_WORDS.name.save ||
    words.name.back !== DEFAULT_WORDS.name.back ||
    words.name.case !== DEFAULT_WORDS.name.case;
  const gap = Math.floor((NAME_BAR_WIDTH - 1 - saveSize - backSize - caseSize) / 2);
  const nameBack = isCustom ? 1 + saveSize + gap : DEFAULT_NAME_BACK;
  return {
    hintsBack: HINTS_BAR_EDGE - measureWidth(pickHintsBackWord(words)) - BAR_BUTTON_PADDING,
    stepsForward: STEPS_BAR_EDGE - measureWidth(pickStepsForwardWord(words)) - BAR_BUTTON_PADDING,
    digitsBack: HINTS_BAR_EDGE - measureWidth(words.digits.cancel) - BAR_BUTTON_PADDING,
    nameBack,
    nameCase: isCustom ? nameBack + backSize + gap : DEFAULT_NAME_CASE,
    nameGap: isCustom ? gap : DEFAULT_NAME_GAP,
  };
}

export function checkWordsFit(words: Words, listCell: number, reportProblem: ReportProblem): void {
  const places = measureWordPlaces(words);
  const checkRoom = (where: Path, text: string, from: number, to: number, neighbor: string) => {
    const room = Math.max(0, Math.floor((to - from) / CHARACTER_WIDTH));
    if (from + text.length * CHARACTER_WIDTH > to)
      reportProblem(
        where,
        describeTooLong(text, room, ` beside "${neighbor}"`),
        measureOverflow(text, room),
      );
  };
  for (const key of HINT_KEYS) {
    checkRoom(
      [WORDS_KEY, "hints", key],
      words.hints[key],
      HINT_START,
      places.hintsBack - BAR_GAP_ROOM,
      pickHintsBackWord(words),
    );
  }
  checkRoom(
    [WORDS_KEY, "hints", "change"],
    words.hints.change,
    HINT_CHANGE_START,
    places.hintsBack - BAR_GAP_ROOM,
    pickHintsBackWord(words),
  );
  checkRoom(
    [WORDS_KEY, "steps", "previous"],
    words.steps.previous,
    STEPS_PREVIOUS_START,
    places.stepsForward - BAR_GAP_ROOM,
    pickStepsForwardWord(words),
  );
  checkRoom(
    [WORDS_KEY, "digits", "keep"],
    words.digits.keep,
    DIGITS_KEEP_START,
    places.digitsBack - BAR_GAP_ROOM,
    words.digits.cancel,
  );
  if (places.nameGap < NAME_BUTTON_GAP) {
    const needs =
      NAME_BUTTON_COUNT * NAME_BUTTON_PADDING +
      (words.name.save.length + words.name.back.length + words.name.case.length) * CHARACTER_WIDTH +
      (NAME_BUTTON_COUNT - 1) * NAME_BUTTON_GAP;
    reportProblem(
      [WORDS_KEY, "name"],
      `"${words.name.save}", "${words.name.back}" and "${words.name.case}" need ${needs} pixels together, and only ${NAME_BAR_WIDTH - 1} fit. Shorten one of them.`,
    );
  }
  const valueRoom = Math.max(MINIMUM_VALUE_ROOM, VALUE_ROOM_CHARACTERS * listCell);
  const valueCharacters = Math.floor(valueRoom / listCell);
  const switchWord = pickLongest(words.on, words.off);
  if (switchWord.length > valueCharacters)
    reportProblem(
      [WORDS_KEY, switchWord === words.on ? "on" : "off"],
      `"${switchWord}" is ${switchWord.length} characters, and only ${valueCharacters} fit. Shorten it, or use a smaller ${mention("text")}.`,
      measureOverflow(switchWord, valueCharacters),
    );
  const pickedCharacters = valueCharacters - PICKED_COUNT_CHARACTERS;
  if (words.picked.length > pickedCharacters)
    reportProblem(
      [WORDS_KEY, "picked"],
      `"${words.picked}" is ${words.picked.length} characters, and only ${pickedCharacters} fit after the count. Shorten it, or use a smaller ${mention("text")}.`,
      measureOverflow(words.picked, pickedCharacters),
    );
}

export function buildWhenReason(
  words: Words,
  label: string,
  state: keyof Words["whenHelp"],
): string {
  return words.whenHelp[state].replace(LABEL_PLACEHOLDER, label);
}

export interface ValueWords {
  switchCharacters: number;
  pickedCharacters: number;
}

export function readValueWords(words: Words): ValueWords {
  return {
    switchCharacters: Math.max(words.on.length, words.off.length),
    pickedCharacters: words.picked.length,
  };
}

export const DEFAULT_VALUE_WORDS: ValueWords = readValueWords(DEFAULT_WORDS);
