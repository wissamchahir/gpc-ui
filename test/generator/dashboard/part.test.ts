import { test } from "node:test";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { DASHBOARD_PAGE, RESTYLED_DASHBOARD } from "../layouts.ts";

const LEAD_IN_STEPS: readonly Step[] = [
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_DOWN",
];
const DASHBOARD_WALK: readonly Step[] = [...LEAD_IN_STEPS, "PS5_CROSS", "PS5_DOWN", "PS5_CIRCLE"];

const CASES = [
  { name: "a dashboard", file: DASHBOARD_PAGE, steps: DASHBOARD_WALK },
  { name: "a restyled dashboard", file: RESTYLED_DASHBOARD, steps: DASHBOARD_WALK },
];

for (const { name, file, steps } of CASES) {
  test(`the stripped script draws the same frames for ${name}`, () => {
    checkFrames(file, steps);
  });
}
