import { test } from "node:test";
import { checkFrames, playFromCurrentScreen, REOPEN_STEPS } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RESTYLED_START, SPLASH_WELCOME } from "../layouts.ts";

const STEPS: readonly Step[] = [
  100,
  "PS5_CROSS",
  400,
  "PS5_DOWN",
  600,
  "PS5_UP",
  "PS5_CROSS",
  50,
  ...REOPEN_STEPS,
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_CROSS",
];

test("the stripped script draws the same frames for a splash and a welcome card", () => {
  checkFrames(SPLASH_WELCOME, STEPS, playFromCurrentScreen);
});

test("the stripped script draws the same frames for a restyled splash and welcome card", () => {
  checkFrames(
    RESTYLED_START,
    [...STEPS.slice(0, 1), 1000, ...STEPS.slice(1)],
    playFromCurrentScreen,
  );
});

test("opening the menu during the splash or the welcome card skips them", () => {
  checkFrames(
    SPLASH_WELCOME,
    [100, ...REOPEN_STEPS, "PS5_CROSS", "PS5_CIRCLE", "PS5_CROSS"],
    playFromCurrentScreen,
  );
  checkFrames(
    RESTYLED_START,
    [100, 1000, "PS5_DOWN", ...REOPEN_STEPS, "PS5_CROSS", "PS5_CIRCLE"],
    playFromCurrentScreen,
  );
});
