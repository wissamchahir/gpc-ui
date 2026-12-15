import { test } from "node:test";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RESTYLED_TABS, TABS_PAGE } from "../layouts.ts";

const STEPS: readonly Step[] = [
  "PS5_R1",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_R1",
  "PS5_L1",
  "PS5_UP",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for tabs", () => {
  checkFrames(TABS_PAGE, STEPS);
});

test("the stripped script draws the same frames for restyled tabs", () => {
  checkFrames(RESTYLED_TABS, STEPS);
});

const REMEMBERING: MenuFile = { ...TABS_PAGE, rememberCursor: true };

test("the stripped script draws the same frames for tabs that remember each cursor", () => {
  checkFrames(REMEMBERING, STEPS);
});
