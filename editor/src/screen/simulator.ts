import { readSeconds } from "gpc-ui/generator/canvas/duration.ts";
import { SAVER_DURATION } from "gpc-ui/generator/canvas/screens.ts";
import { readSplashSeconds } from "gpc-ui/generator/canvas/splash.ts";
import { compile, Zen } from "gpc-ui/simulator/index.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { readAt } from "../document/path.ts";
import {
  CONFIRM_BUTTON,
  DEFAULT_OPEN_BUTTON,
  DOWN_BUTTON,
  MENU_BUTTON,
  toButton,
} from "./buttons.ts";

export type ZenFocus = "boot" | "splash" | "welcome" | "home" | "screenSaver" | "menu";
export type Program = Zen["program"];
export type CompileCache = (script: string) => Program | null;

const COMPILE_CACHE_SIZE = 40;
const SETTLE_MILLISECONDS = 40;
const SPLASH_MARGIN_MILLISECONDS = 100;
const WELCOME_SETTLE_STEPS = 3;
const CURSOR_STEP_LIMIT = 200;
const MILLISECONDS_PER_SECOND = 1000;
const SPLASH_KEY = "splash";
const SECONDS_KEY = "seconds";
const SCREEN_SAVER_KEY = "screenSaver";
const AFTER_KEY = "after";
const SCREEN_SAVER_MARGIN_MILLISECONDS = 100;

export const CURSOR_VARIABLE = "cursor";

export function createCompileCache(): CompileCache {
  const programs = new Map<string, Program | null>();
  return (script) => {
    const known = programs.get(script);
    if (known !== undefined) return known;
    const result = compile(script);
    const program = result.kind === "compiled" ? result.program : null;
    const oldest = programs.keys().next();
    if (programs.size >= COMPILE_CACHE_SIZE && oldest.done !== true) programs.delete(oldest.value);
    programs.set(script, program);
    return program;
  };
}

export function readVariable(zen: Zen, name: string): number | null {
  const entry = zen.program.variables.get(name);
  return entry === undefined ? null : (zen.memory[entry.slot] ?? null);
}

function readOpenButton(file: MenuFile): string {
  const open = file["open"];
  return toButton(typeof open === "string" ? open : DEFAULT_OPEN_BUTTON);
}

function openMenu(zen: Zen, file: MenuFile): void {
  const button = readOpenButton(file);
  zen.press(button);
  zen.run(SETTLE_MILLISECONDS);
  zen.tap(MENU_BUTTON);
  zen.release(button);
  zen.run(SETTLE_MILLISECONDS);
}

function waitForSplash(zen: Zen, file: MenuFile): void {
  if (file[SPLASH_KEY] === undefined) return;
  const seconds = readAt(file, [SPLASH_KEY, SECONDS_KEY]);
  const duration = readSplashSeconds(seconds);
  zen.run(duration * MILLISECONDS_PER_SECOND + SPLASH_MARGIN_MILLISECONDS);
}

function skipToHome(zen: Zen, file: MenuFile): void {
  waitForSplash(zen, file);
  if (file["welcome"] === undefined) return;
  zen.run(SETTLE_MILLISECONDS);
  zen.tap(CONFIRM_BUTTON);
  zen.run(SETTLE_MILLISECONDS * WELCOME_SETTLE_STEPS);
}

function waitForScreenSaver(zen: Zen, file: MenuFile): void {
  const seconds = readAt(file, [SCREEN_SAVER_KEY, AFTER_KEY]);
  const duration = readSeconds(seconds, SAVER_DURATION);
  zen.run(duration * MILLISECONDS_PER_SECOND + SCREEN_SAVER_MARGIN_MILLISECONDS);
}

function stepCursorTo(zen: Zen, target: number): void {
  for (let step = 0; step < CURSOR_STEP_LIMIT; step += 1) {
    const before = readVariable(zen, CURSOR_VARIABLE);
    if (before === null || before >= target) return;
    zen.tap(DOWN_BUTTON);
    zen.run(SETTLE_MILLISECONDS);
    const after = readVariable(zen, CURSOR_VARIABLE);
    if (after === null || after <= before) return;
  }
}

function moveCursor(zen: Zen, cursor: readonly number[]): void {
  cursor.forEach((target, depth) => {
    if (depth > 0) {
      zen.tap(CONFIRM_BUTTON);
      zen.run(SETTLE_MILLISECONDS);
    }
    stepCursorTo(zen, target);
  });
}

export function startZen(
  program: Program,
  file: MenuFile,
  focus: ZenFocus,
  cursor: readonly number[],
): Zen {
  const zen = new Zen(program);
  zen.run(SETTLE_MILLISECONDS);
  switch (focus) {
    case "boot":
    case "splash":
      return zen;
    case "welcome":
      waitForSplash(zen, file);
      zen.run(SETTLE_MILLISECONDS);
      return zen;
    case "home":
      skipToHome(zen, file);
      return zen;
    case "screenSaver":
      skipToHome(zen, file);
      waitForScreenSaver(zen, file);
      return zen;
    case "menu":
      skipToHome(zen, file);
      openMenu(zen, file);
      moveCursor(zen, cursor);
      return zen;
    default: {
      const unhandled: never = focus;
      return unhandled;
    }
  }
}
