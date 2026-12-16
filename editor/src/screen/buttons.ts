import type { IconName } from "../design-system/icon/paths.ts";

const BUTTON_PREFIX = "PS5_";

export const OPEN_BUTTONS = ["L2", "R2", "L1", "R1"] as const;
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

type Pad = {
  readonly label: string;
  readonly button: string;
  readonly icon: IconName;
  readonly hint: string;
};

export const PAD_BUTTONS: readonly Pad[] = [
  { label: "Up", button: UP_BUTTON, icon: "up", hint: "↑" },
  { label: "Down", button: DOWN_BUTTON, icon: "down", hint: "↓" },
  { label: "Left", button: LEFT_BUTTON, icon: "left", hint: "←" },
  { label: "Right", button: RIGHT_BUTTON, icon: "right", hint: "→" },
  { label: "Cross", button: CONFIRM_BUTTON, icon: "cross", hint: "Enter" },
  { label: "Circle", button: CANCEL_BUTTON, icon: "circle", hint: "Esc" },
];
