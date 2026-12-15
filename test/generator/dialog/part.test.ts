import { test } from "node:test";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RESET_DIALOG, RESTYLED_DIALOG } from "../layouts.ts";

const DIALOG_STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_RIGHT",
  "PS5_CIRCLE",
  "PS5_CROSS",
  "PS5_RIGHT",
  "PS5_CROSS",
];

test("the stripped script draws the same frames for a reset with a question", () => {
  checkFrames(RESET_DIALOG, DIALOG_STEPS);
});

test("the stripped script draws the same frames for a restyled dialog and message", () => {
  checkFrames(RESTYLED_DIALOG, [
    ...DIALOG_STEPS,
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_CROSS",
    "PS5_LEFT",
    "PS5_CROSS",
    2500,
    "PS5_L2",
  ]);
});
