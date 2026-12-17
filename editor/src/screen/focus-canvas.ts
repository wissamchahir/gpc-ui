import {
  MAXIMUM_SCREEN_SAVER_SECONDS,
  MILLISECONDS_PER_SECOND,
} from "gpc-ui/generator/menu/limits.ts";
import { Zen } from "gpc-ui/simulator/index.ts";
import type { ScreenKey } from "../catalog/kinds.ts";
import type { MenuFile } from "../document/menu-file.ts";
import type { Program } from "./simulator.ts";

const START_TIMER = "start_milliseconds_left";
const START_STAGE = "start_stage";
const SLEEP_TIMER = "status_milliseconds_left";
const IDLE_TIMER = "screen_saver_idle_time";
const TIMER_MILLISECONDS = MAXIMUM_SCREEN_SAVER_SECONDS * MILLISECONDS_PER_SECOND;
const START_FINISHED = 0;

function setVariable(zen: Zen, name: string, value: number) {
  const variable = zen.program.variables.get(name);
  if (variable) zen.memory[variable.slot] = value;
}

export function focusCanvas(program: Program, screen: ScreenKey, file: MenuFile) {
  const focus = (zen: Zen) => {
    switch (screen) {
      case "splash":
        break;
      case "welcome":
        setVariable(zen, START_TIMER, file["splash"] ? 0 : TIMER_MILLISECONDS);
        break;
      case "status":
        setVariable(zen, START_STAGE, START_FINISHED);
        setVariable(zen, SLEEP_TIMER, TIMER_MILLISECONDS);
        break;
      case "screenSaver":
        setVariable(zen, IDLE_TIMER, TIMER_MILLISECONDS);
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
