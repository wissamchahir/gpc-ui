import { test } from "node:test";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { PICTURE_PAGE, RESTYLED_PICTURE } from "../layouts.ts";

const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CROSS",
  "PS5_UP",
  "PS5_CIRCLE",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for a picture screen", () => {
  checkFrames(PICTURE_PAGE, STEPS);
});

test("the stripped script draws the same frames for a restyled picture screen", () => {
  checkFrames(RESTYLED_PICTURE, STEPS);
});
