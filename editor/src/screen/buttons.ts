export const KEY_BUTTONS: Readonly<Record<string, string>> = {
  ArrowUp: "PS5_UP",
  ArrowDown: "PS5_DOWN",
  ArrowLeft: "PS5_LEFT",
  ArrowRight: "PS5_RIGHT",
  Enter: "PS5_CROSS",
  " ": "PS5_CROSS",
  Escape: "PS5_CIRCLE",
  Backspace: "PS5_CIRCLE",
};

export const PAD_BUTTONS: readonly { readonly label: string; readonly button: string }[] = [
  { label: "Up", button: "PS5_UP" },
  { label: "Down", button: "PS5_DOWN" },
  { label: "Left", button: "PS5_LEFT" },
  { label: "Right", button: "PS5_RIGHT" },
  { label: "Cross", button: "PS5_CROSS" },
  { label: "Circle", button: "PS5_CIRCLE" },
];
