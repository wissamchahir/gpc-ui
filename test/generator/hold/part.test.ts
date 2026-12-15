import { test } from "node:test";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { HOLD_RESET, RESTYLED_HOLD } from "../layouts.ts";

const HOLD_PARTS = 4;

const hold = (milliseconds: number): Step[] => [
  { press: "PS5_CROSS" },
  ...Array.from({ length: HOLD_PARTS }, () => milliseconds / HOLD_PARTS),
  { release: "PS5_CROSS" },
  20,
];

const HOLD_STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  ...hold(400),
  ...hold(1200),
  600,
  800,
  "PS5_UP",
  "PS5_CROSS",
  "PS5_DOWN",
  ...hold(200),
  "PS5_DOWN",
  ...hold(1000),
  "PS5_L2",
];

test("the stripped script draws the same frames for a reset you hold", () => {
  checkFrames(HOLD_RESET, HOLD_STEPS);
});

test("the stripped script draws the same frames for a restyled hold progress", () => {
  checkFrames(RESTYLED_HOLD, HOLD_STEPS);
});
