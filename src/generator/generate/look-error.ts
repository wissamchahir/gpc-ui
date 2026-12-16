import { MenuError } from "../menu/error.ts";

const LOOK_PROBLEM = {
  path: [],
  message:
    "Something in the menu is too big or too far across for the Zen to draw. Make the parts smaller, or use smaller borders and padding.",
};

export class LookError extends MenuError {
  constructor() {
    super([LOOK_PROBLEM]);
  }
}
