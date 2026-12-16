import type { ControllerRule } from "./visibility.ts";

export const CONTROLLER_HINTS: Readonly<Record<ControllerRule, string>> = {
  playstation: "Needs a PlayStation controller",
  ps5: "Needs a PS5 controller",
  xbox: "Needs an Xbox controller",
};

export const EXAMPLE_SETTING_NAME = "rapid fire";
