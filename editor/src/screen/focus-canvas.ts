import {
  MAXIMUM_SCREEN_SAVER_SECONDS,
  MILLISECONDS_PER_SECOND,
} from "gpc-ui/generator/menu/limits.ts";
import { Zen } from "gpc-ui/simulator/index.ts";
import type { ScreenKey } from "../catalog/kinds.ts";
import { hasCanvas, type MenuFile } from "../document/menu-file.ts";
import type { Program } from "./simulator.ts";

const START_TIMER = "start_milliseconds_left";
const START_STAGE = "start_stage";
const SLEEP_TIMER = "status_milliseconds_left";
const IDLE_TIMER = "screen_saver_idle_time";
const MAXIMUM_IDLE_MILLISECONDS = MAXIMUM_SCREEN_SAVER_SECONDS * MILLISECONDS_PER_SECOND;
const START_FINISHED = 0;

function setVariable(zen: Zen, name: string, value: number) {
  const variable = zen.program.variables.get(name);
  if (variable) zen.memory[variable.slot] = value;
}

function pauseTimer(zen: Zen, name: string) {
  const variable = zen.program.variables.get(name);
  if (!variable) return;
  const remaining = zen.memory[variable.slot];
  if (remaining !== undefined && remaining > 0)
    zen.memory[variable.slot] = remaining + zen.lastCycleMilliseconds;
}

export function focusCanvas(program: Program, screen: ScreenKey, file: MenuFile) {
  const focus = (zen: Zen) => {
    switch (screen) {
      case "splash":
        pauseTimer(zen, START_TIMER);
        break;
      case "welcome":
        if (hasCanvas(file, "splash")) setVariable(zen, START_TIMER, 0);
        else pauseTimer(zen, START_TIMER);
        break;
      case "status":
        setVariable(zen, START_STAGE, START_FINISHED);
        pauseTimer(zen, SLEEP_TIMER);
        break;
      case "screenSaver":
        setVariable(zen, IDLE_TIMER, MAXIMUM_IDLE_MILLISECONDS);
        break;
      default:
        return screen satisfies never;
    }
    return 0;
  };
  const zen = new Zen({ ...program, initializers: [...program.initializers, focus] });
  zen.step();
  return zen;
}
