import type { Controller } from "../controller-button/controller.ts";
import { BUTTONS } from "./buttons.ts";

export function nameButton(key: string, controller: Controller): string {
  const found = BUTTONS.find((button) => button.key === key);
  return found === undefined ? key : found[controller];
}
