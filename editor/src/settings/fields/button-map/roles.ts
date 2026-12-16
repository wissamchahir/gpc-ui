type Role = {
  readonly key: string;
  readonly label: string;
  readonly fallback: string;
  readonly isFaceOnly: boolean;
};

export const ROLES: readonly Role[] = [
  { key: "menu", label: "Open menu", fallback: "OPTIONS", isFaceOnly: false },
  { key: "up", label: "Up", fallback: "UP", isFaceOnly: false },
  { key: "down", label: "Down", fallback: "DOWN", isFaceOnly: false },
  { key: "left", label: "Left", fallback: "LEFT", isFaceOnly: false },
  { key: "right", label: "Right", fallback: "RIGHT", isFaceOnly: false },
  { key: "accept", label: "Select", fallback: "CROSS", isFaceOnly: true },
  { key: "back", label: "Back", fallback: "CIRCLE", isFaceOnly: true },
  { key: "previous", label: "Previous page", fallback: "L1", isFaceOnly: false },
  { key: "next", label: "Next page", fallback: "R1", isFaceOnly: false },
  { key: "reset", label: "Reset", fallback: "SQUARE", isFaceOnly: true },
  { key: "extra", label: "Row menu", fallback: "TRIANGLE", isFaceOnly: true },
];
