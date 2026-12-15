import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import {
  CIRCLE,
  CROSS,
  DOWN,
  LEFT,
  REOPEN_STEPS,
  RIGHT,
  UP,
  testStrippedFrames,
} from "../frames.ts";
import type { Case } from "../frames.ts";
import { buildMenuFile, RAPID_FIRE } from "../layouts.ts";

const buildMenu = (items: DrawingItem[], extra: Record<string, unknown> = {}): MenuFile =>
  buildMenuFile("Reference", items, { listEnds: "stop", ...extra });

const WRAP_ENDS = buildMenu(
  [RAPID_FIRE, { switch: "Aim", id: "aim" }, { switch: "Duck", id: "duck" }],
  { listEnds: "wrap" },
);
const SAVED_TOAST = buildMenu([RAPID_FIRE], { save: undefined });
const PICK_LIST = buildMenu([
  {
    choice: "Weapon",
    id: "weapon",
    options: ["AR", "SMG", "Sniper", "Pistol", "Shotgun", "Bow", "Blade"],
    default: "SMG",
  },
]);
const HELP_LINE = buildMenu(
  [
    { ...RAPID_FIRE, help: "Fires fast while held" },
    { switch: "Aim", id: "aim" },
  ],
  { hints: true },
);

const CASES: readonly Case[] = [
  {
    name: "wrapping list ends",
    file: WRAP_ENDS,
    steps: [DOWN, DOWN, DOWN, UP, CROSS, UP, CROSS, UP, DOWN, CIRCLE],
  },
  {
    name: "the Saved toast",
    file: SAVED_TOAST,
    steps: [
      CROSS,
      CIRCLE,
      500,
      800,
      ...REOPEN_STEPS,
      CIRCLE,
      300,
      ...REOPEN_STEPS,
      CROSS,
      "PS5_OPTIONS",
      1300,
    ],
  },
  {
    name: "the pick list",
    file: PICK_LIST,
    steps: [
      CROSS,
      DOWN,
      DOWN,
      DOWN,
      DOWN,
      CROSS,
      LEFT,
      RIGHT,
      RIGHT,
      CROSS,
      UP,
      UP,
      CIRCLE,
      CROSS,
      DOWN,
      CROSS,
      CIRCLE,
    ],
  },
  { name: "the default help line", file: HELP_LINE, steps: [DOWN, CROSS, UP, CROSS, DOWN, CIRCLE] },
];

testStrippedFrames(CASES);
