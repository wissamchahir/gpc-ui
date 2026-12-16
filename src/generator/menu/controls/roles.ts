import { OPTIONS_BUTTON, findButton, shortenButtonName } from "./buttons.ts";
import type { ParsedMenuFile } from "../schema/file.ts";
import type { ControlRole } from "../schema/controls.ts";
import { CONTROL_ROLES, describeUnknownControlButton } from "../schema/controls.ts";
import { mention } from "../mention.ts";
import type { ReportProblem } from "../reader.ts";

const DEFAULT_CONTROLS: Readonly<Record<ControlRole, string>> = {
  menu: OPTIONS_BUTTON,
  up: "PS5_UP",
  down: "PS5_DOWN",
  left: "PS5_LEFT",
  right: "PS5_RIGHT",
  accept: "PS5_CROSS",
  back: "PS5_CIRCLE",
  previous: "PS5_L1",
  next: "PS5_R1",
  reset: "PS5_SQUARE",
  extra: "PS5_TRIANGLE",
};
const CONTROLS_KEY = "controls";
const FACE_ROLES: readonly ControlRole[] = ["accept", "back", "reset", "extra"];
const FACE_BUTTONS: readonly string[] = ["PS5_CROSS", "PS5_CIRCLE", "PS5_SQUARE", "PS5_TRIANGLE"];

export function readControlRoles(
  file: ParsedMenuFile,
  open: string,
  reportProblem: ReportProblem,
): Record<ControlRole, string> {
  const controls = { ...DEFAULT_CONTROLS };
  const given = file.controls;
  if (given === undefined) return controls;
  for (const role of CONTROL_ROLES) {
    const name = given[role];
    if (name === undefined) continue;
    const button = findButton(name);
    if (button === undefined) {
      reportProblem([CONTROLS_KEY, role], describeUnknownControlButton(name));
      continue;
    }
    if (FACE_ROLES.includes(role) && !FACE_BUTTONS.includes(button))
      reportProblem(
        [CONTROLS_KEY, role],
        "This button shows on screen as a face button. Pick CROSS, CIRCLE, SQUARE or TRIANGLE.",
      );
    controls[role] = button;
  }
  const roleByButton = new Map<string, ControlRole>();
  for (const role of CONTROL_ROLES) {
    const existingRole = roleByButton.get(controls[role]);
    if (existingRole !== undefined)
      reportProblem(
        [CONTROLS_KEY, role],
        `${shortenButtonName(controls[role])} is already the button for ${mention(existingRole)}. Pick another button.`,
      );
    roleByButton.set(controls[role], role);
  }
  if (open === controls.menu)
    reportProblem(
      [CONTROLS_KEY, "menu"],
      `${shortenButtonName(controls.menu)} is already the button held to ${mention("open")} the menu. Pick another button.`,
    );
  return controls;
}
