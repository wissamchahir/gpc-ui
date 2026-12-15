export const PLAYSTATION_PREFIX = "PS5_";
export const OPTIONS_BUTTON = "PS5_OPTIONS";

const BUTTONS: Readonly<Record<string, string>> = {
  UP: "PS5_UP",
  DOWN: "PS5_DOWN",
  LEFT: "PS5_LEFT",
  RIGHT: "PS5_RIGHT",
  CROSS: "PS5_CROSS",
  CIRCLE: "PS5_CIRCLE",
  SQUARE: "PS5_SQUARE",
  TRIANGLE: "PS5_TRIANGLE",
  L1: "PS5_L1",
  R1: "PS5_R1",
  L2: "PS5_L2",
  R2: "PS5_R2",
  L3: "PS5_L3",
  R3: "PS5_R3",
  OPTIONS: OPTIONS_BUTTON,
  SHARE: "PS5_SHARE",
  TOUCH: "PS5_TOUCH",
  A: "PS5_CROSS",
  B: "PS5_CIRCLE",
  X: "PS5_SQUARE",
  Y: "PS5_TRIANGLE",
  LB: "PS5_L1",
  RB: "PS5_R1",
  LT: "PS5_L2",
  RT: "PS5_R2",
  LS: "PS5_L3",
  RS: "PS5_R3",
  MENU: OPTIONS_BUTTON,
  VIEW: "PS5_SHARE",
};

export function shortenButtonName(button: string): string {
  return button.replace(PLAYSTATION_PREFIX, "");
}

export function findButton(name: string): string | undefined {
  return BUTTONS[name.trim().toUpperCase()];
}
