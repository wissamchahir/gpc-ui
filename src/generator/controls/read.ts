import { findButton, PLAYSTATION_PREFIX } from "../menu/controls/buttons.ts";
import { findConstantValue } from "../../simulator/device/constants.ts";
import type { Menu } from "../menu/model.ts";
import { MenuError } from "../menu/error.ts";
import { mention } from "../menu/mention.ts";
import type { Problem } from "../menu/problem.ts";
import { readLibraryFile } from "../library/files.ts";
import { LIBRARY_ANCHORS } from "../library/anchors.ts";
import type { Look } from "../options/catalog.ts";
import {
  BLOCKS,
  CONTROL_ACTIONS,
  FIRES,
  convertToConstantCase,
  findLookValue,
} from "../options/catalog.ts";
import type { ControlAction, Value } from "../options/catalog.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

interface ActionControl {
  readonly button: string;
  readonly modifier: string;
  readonly trigger: (typeof FIRES)[number];
  readonly hold: number;
}

export interface Controls {
  readonly actions: Readonly<Record<ControlAction, ActionControl>>;
  readonly doubleTap: number;
  readonly repeat: {
    readonly delay: number;
    readonly every: number;
    readonly fastEvery: number;
    readonly fastAfter: number;
    readonly fastStep: number;
  } | null;
  readonly shouldFlipSwitchWithArrows: boolean;
  readonly block: (typeof BLOCKS)[number];
  readonly isCloseGiven: boolean;
}

const IDLE_TIME_RESET = "idle_time = 0;";
const REPEATING_ACTIONS: readonly ControlAction[] = ["up", "down", "valueLeft", "valueRight"];
const MENU_ACTIONS = CONTROL_ACTIONS.filter((action) => action !== "open");
const BUTTON_PROPERTIES = new Set(CONTROL_ACTIONS.flatMap((action) => [action, `${action}With`]));
const buildPlaceholder = (action: ControlAction) =>
  `${LIBRARY_ANCHORS.buttonPrefix}${convertToConstantCase(action)}`;
const shortenName = (code: string) =>
  code.startsWith(PLAYSTATION_PREFIX) ? code.slice(PLAYSTATION_PREFIX.length) : code;

export function applyPlayStationNames(drawing: Look): Look {
  const given = drawing["controls"];
  if (!given) return drawing;
  const named = Object.fromEntries(
    Object.entries(given).map(([property, value]) => {
      if (!BUTTON_PROPERTIES.has(property) || typeof value !== "string" || value === "none")
        return [property, value];
      const code = findButton(value);
      return [property, code ? shortenName(code) : value];
    }),
  );
  return { ...drawing, controls: named };
}

function readMenuControls(model: Menu): Look {
  const menuControls = model.controls;
  const look: Record<string, string> = {
    open: shortenName(menuControls.menu),
    openWith: shortenName(model.open),
    close: shortenName(menuControls.menu),
    back: shortenName(menuControls.back),
    select: shortenName(menuControls.accept),
    up: shortenName(menuControls.up),
    down: shortenName(menuControls.down),
    valueLeft: shortenName(menuControls.left),
    valueRight: shortenName(menuControls.right),
    pageLeft: shortenName(menuControls.previous),
    pageRight: shortenName(menuControls.next),
    reset: shortenName(menuControls.reset),
  };
  return { controls: look };
}

const CONTROLS_PATH = ["drawing", "controls"];

const isTrigger = (candidate: Value): candidate is ActionControl["trigger"] =>
  FIRES.some((trigger) => trigger === candidate);
const isBlock = (candidate: Value): candidate is Controls["block"] =>
  BLOCKS.some((block) => block === candidate);

export function readControls(
  drawing: Look | undefined,
  model: Menu,
  hasHoldRows: boolean,
): Controls {
  const chain = [readMenuControls(model), drawing];
  const readLookValue = (property: string) => findLookValue("controls", property, chain);
  const readNumber = (property: string) => {
    const given = readLookValue(property);
    if (typeof given !== "number") throw new Error(`controls: ${property} must be a number`);
    return given;
  };
  const readTrigger = (property: string) => {
    const given = readLookValue(property);
    if (!isTrigger(given)) throw new Error(`controls: ${property} must be a known trigger`);
    return given;
  };
  const buildButtonName = (name: Value) => (name === "none" ? "" : `${PLAYSTATION_PREFIX}${name}`);
  const readAction = (action: ControlAction): ActionControl => ({
    button: buildButtonName(readLookValue(action)),
    modifier: buildButtonName(readLookValue(`${action}With`)),
    trigger: readTrigger(`${action}Fires`),
    hold: readNumber(`${action}Hold`),
  });
  const actions: Record<ControlAction, ActionControl> = {
    open: readAction("open"),
    close: readAction("close"),
    back: readAction("back"),
    select: readAction("select"),
    up: readAction("up"),
    down: readAction("down"),
    valueLeft: readAction("valueLeft"),
    valueRight: readAction("valueRight"),
    pageLeft: readAction("pageLeft"),
    pageRight: readAction("pageRight"),
    reset: readAction("reset"),
  };
  const repeat = readLookValue("repeat")
    ? {
        delay: readNumber("repeatDelay"),
        every: readNumber("repeatEvery"),
        fastEvery: readNumber("repeatFastEvery"),
        fastAfter: readNumber("repeatFastAfter"),
        fastStep: readNumber("repeatFastStep"),
      }
    : null;
  const block = readLookValue("block");
  if (!isBlock(block)) throw new Error("controls: block must be a known mode");
  const controls: Controls = {
    actions,
    doubleTap: readNumber("doubleTap"),
    repeat,
    shouldFlipSwitchWithArrows: readLookValue("arrowsFlipSwitch") === true,
    block,
    isCloseGiven: ["close", "closeWith", "closeFires", "closeHold"].some(
      (property) => drawing?.["controls"]?.[property] !== undefined,
    ),
  };
  const problems = findControlProblems(controls);
  const select = actions.select.trigger;
  if (hasHoldRows && select !== "press")
    problems.push({
      path: [...CONTROLS_PATH, "selectFires"],
      message: `Select fires on ${select === "doubleTap" ? "a double tap" : select}, but this menu has a hold action, which fills while select is held. Let select fire on press, or turn off the row's hold.`,
    });
  if (problems.length > 0) throw new MenuError(problems);
  return controls;
}

const canShare = (left: ActionControl, right: ActionControl) =>
  new Set([left.trigger, right.trigger]).size === 2 &&
  [left.trigger, right.trigger].every((trigger) => trigger === "release" || trigger === "hold");

function findControlProblems(controls: Controls): Problem[] {
  const problems: Problem[] = [];
  const { actions, repeat } = controls;
  for (const action of CONTROL_ACTIONS) {
    if (actions[action].modifier === actions[action].button)
      problems.push({
        path: [...CONTROLS_PATH, `${action}With`],
        message: `${mention(action)} is held with its own button. Pick another button, or "none".`,
      });
  }
  MENU_ACTIONS.forEach((action, index) => {
    for (const other of MENU_ACTIONS.slice(index + 1)) {
      const left = actions[action];
      const right = actions[other];
      if (left.button !== right.button || left.modifier !== right.modifier || canShare(left, right))
        continue;
      const name =
        (left.modifier ? `${shortenName(left.modifier)} + ` : "") + shortenName(left.button);
      problems.push({
        path: [...CONTROLS_PATH, other],
        message: `${mention(action)} and ${mention(other)} are both ${name}. Give each its own button, or let one fire on release and the other on hold.`,
      });
    }
  });
  if (repeat && repeat.fastEvery > repeat.every)
    problems.push({
      path: [...CONTROLS_PATH, "repeatFastEvery"],
      message: `The fast repeat, every ${repeat.fastEvery} ms, is slower than the normal repeat, every ${repeat.every} ms. Use ${repeat.every} ms or less.`,
    });
  if (repeat && repeat.fastAfter !== 0 && repeat.fastAfter < repeat.delay)
    problems.push({
      path: [...CONTROLS_PATH, "repeatFastAfter"],
      message: `The fast repeat starts at ${repeat.fastAfter} ms, before the first repeat at ${repeat.delay} ms. Use ${repeat.delay} ms or more, or 0 for never.`,
    });
  return problems;
}

const shouldRepeat = (controls: Controls, action: ControlAction) =>
  controls.repeat !== null &&
  REPEATING_ACTIONS.includes(action) &&
  controls.actions[action].trigger === "press";

function buildTriggerExpression(controls: Controls, action: ControlAction): string {
  const { button, trigger, hold } = controls.actions[action];
  switch (trigger) {
    case "release":
      return `event_release(${button})`;
    case "hold":
      return `is_control_held(${button}, ${hold})`;
    case "doubleTap":
      return `is_control_tapped_twice(${button})`;
    case "press":
      return shouldRepeat(controls, action)
        ? `should_control_repeat(${button})`
        : `event_press(${button})`;
    default: {
      const unhandledTrigger: never = trigger;
      return unhandledTrigger;
    }
  }
}

const buildHeldCheck = (modifier: string, expression: string) =>
  `(get_ival(${modifier}) && ${expression})`;

const buildUnheldCheck = (modifier: string, expression: string) =>
  `(!get_ival(${modifier}) && ${expression})`;

function buildFiredExpression(controls: Controls, action: ControlAction): string {
  const { button, modifier } = controls.actions[action];
  let expression = buildTriggerExpression(controls, action);
  if (modifier) return buildHeldCheck(modifier, expression);
  if (action === "open") return expression;
  const modifiers = new Set(
    MENU_ACTIONS.filter(
      (other) =>
        other !== action &&
        controls.actions[other].button === button &&
        controls.actions[other].modifier,
    ).map((other) => controls.actions[other].modifier),
  );
  for (const unheld of modifiers) expression = buildUnheldCheck(unheld, expression);
  return expression;
}

export function applyControls(text: string, controls: Controls): string {
  let result = text.replaceAll(LIBRARY_ANCHORS.idleReset, buildIdleReset(controls));
  const select = controls.actions.select;
  result = result.replaceAll(
    LIBRARY_ANCHORS.shouldRepeatSelect,
    controls.repeat && select.trigger === "press" && !select.modifier
      ? `(!event_press(${select.button}) && should_control_repeat(${select.button}))`
      : "FALSE",
  );
  for (const action of CONTROL_ACTIONS) {
    const name = buildPlaceholder(action);
    result = result
      .replaceAll(`event_press(${name})`, buildFiredExpression(controls, action))
      .replace(new RegExp(`\\b${name}\\b`, "g"), controls.actions[action].button);
  }
  return result;
}

function buildIdleReset(controls: Controls): string {
  const idleActions = MENU_ACTIONS.filter(
    (action) => action !== "close" && action !== "pageLeft" && action !== "pageRight",
  );
  const codes = [
    ...new Set(
      idleActions
        .flatMap((action) => [controls.actions[action].button, controls.actions[action].modifier])
        .filter(Boolean),
    ),
  ];
  const first = findConstantValue(`${PLAYSTATION_PREFIX}UP`);
  const last = findConstantValue(`${PLAYSTATION_PREFIX}SQUARE`);
  const ranged =
    first === undefined || last === undefined
      ? []
      : codes
          .flatMap((code) => {
            const value = findConstantValue(code);
            return value !== undefined && value >= first && value <= last ? [{ code, value }] : [];
          })
          .sort((left, right) => left.value - right.value)
          .map(({ code }) => code);
  const looped = ranged.length >= 2 ? ranged : [];
  const single = codes.filter((code) => !looped.includes(code));
  const lines = [];
  if (looped.length)
    lines.push(
      `for (scratch_second = ${looped[0]}; scratch_second <= ${looped.at(-1)}; scratch_second++) if (get_ival(scratch_second)) ${IDLE_TIME_RESET}`,
    );
  if (single.length)
    lines.push(`if (${single.map((code) => `get_ival(${code})`).join(" || ")}) ${IDLE_TIME_RESET}`);
  return lines.join("\n    ");
}

const listBlockedButtons = (controls: Controls) => [
  ...new Set(
    CONTROL_ACTIONS.flatMap((action) => [
      controls.actions[action].button,
      controls.actions[action].modifier,
    ]).filter(Boolean),
  ),
];

const areControlsUsed = (controls: Controls) =>
  controls.repeat !== null ||
  CONTROL_ACTIONS.some((action) => controls.actions[action].trigger !== "press");

export function buildControlsHeader(controls: Controls): string {
  const repeat = controls.repeat ?? { delay: 0, every: 1, fastEvery: 1, fastAfter: 0, fastStep: 1 };
  return (
    [
      `define CLOSE_GIVEN = ${encodeFlag(controls.isCloseGiven)};`,
      `define SHOULD_BLOCK_ALL_CONTROLS = ${encodeFlag(controls.block === "all")};`,
      `define SHOULD_BLOCK_MENU_CONTROLS = ${encodeFlag(controls.block === "menu")};`,
      `define DOUBLE_TAP_MILLISECONDS = ${controls.doubleTap};`,
      `define REPEAT_DELAY = ${repeat.delay};`,
      `define REPEAT_EVERY = ${repeat.every};`,
      `define REPEAT_FAST_EVERY = ${repeat.fastAfter ? repeat.fastEvery : repeat.every};`,
      `define REPEAT_FAST_AFTER = ${repeat.fastAfter};`,
      `define REPEAT_FAST_STEP = ${repeat.fastAfter ? repeat.fastStep : 1};`,
      `define ARROWS_FLIP_SWITCH = ${encodeFlag(controls.shouldFlipSwitchWithArrows)};`,
    ].join("\n") + "\n"
  );
}

export function buildControlsCode(controls: Controls): string {
  const blocked =
    controls.block === "menu"
      ? listBlockedButtons(controls)
          .map((pressed) => ` set_val(${pressed}, 0);`)
          .join("")
      : "";
  return (
    (areControlsUsed(controls) ? readLibraryFile("controls/library") : "") +
    `function block_controls() {${blocked} }\n`
  );
}
