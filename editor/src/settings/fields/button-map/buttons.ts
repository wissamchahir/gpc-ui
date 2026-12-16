import type { Controller } from "../controller-button/controller.ts";

type Button = { readonly key: string } & Readonly<Record<Controller, string>>;

export const BUTTONS: readonly Button[] = [
  { key: "CROSS", playstation: "Cross", xbox: "A" },
  { key: "CIRCLE", playstation: "Circle", xbox: "B" },
  { key: "SQUARE", playstation: "Square", xbox: "X" },
  { key: "TRIANGLE", playstation: "Triangle", xbox: "Y" },
  { key: "L1", playstation: "L1", xbox: "LB" },
  { key: "R1", playstation: "R1", xbox: "RB" },
  { key: "L2", playstation: "L2", xbox: "LT" },
  { key: "R2", playstation: "R2", xbox: "RT" },
  { key: "L3", playstation: "L3", xbox: "LS" },
  { key: "R3", playstation: "R3", xbox: "RS" },
  { key: "UP", playstation: "Up", xbox: "Up" },
  { key: "DOWN", playstation: "Down", xbox: "Down" },
  { key: "LEFT", playstation: "Left", xbox: "Left" },
  { key: "RIGHT", playstation: "Right", xbox: "Right" },
  { key: "OPTIONS", playstation: "Options", xbox: "Menu" },
  { key: "SHARE", playstation: "Create", xbox: "View" },
  { key: "TOUCH", playstation: "Touchpad", xbox: "—" },
];

export const FACE_BUTTON_KEYS: ReadonlySet<string> = new Set([
  "CROSS",
  "CIRCLE",
  "SQUARE",
  "TRIANGLE",
]);
