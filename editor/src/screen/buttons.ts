const BUTTON_PREFIX = "PS5_";

const OPEN_BUTTONS = ["L2", "R2", "L1", "R1"] as const;
export const DEFAULT_OPEN_BUTTON = OPEN_BUTTONS[0];

export const toButton = (name: string): string => `${BUTTON_PREFIX}${name}`;

export const MENU_BUTTON = toButton("OPTIONS");
export const CONFIRM_BUTTON = toButton("CROSS");
export const DOWN_BUTTON = toButton("DOWN");
const UP_BUTTON = toButton("UP");
const LEFT_BUTTON = toButton("LEFT");
const RIGHT_BUTTON = toButton("RIGHT");
const CANCEL_BUTTON = toButton("CIRCLE");

export const KEY_BUTTONS: Readonly<Record<string, string>> = {
  ArrowUp: UP_BUTTON,
  ArrowDown: DOWN_BUTTON,
  ArrowLeft: LEFT_BUTTON,
  ArrowRight: RIGHT_BUTTON,
  Enter: CONFIRM_BUTTON,
  " ": CONFIRM_BUTTON,
  Escape: CANCEL_BUTTON,
  Backspace: CANCEL_BUTTON,
};
