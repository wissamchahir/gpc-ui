import { test } from "node:test";
import { checkFrames } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const SEGMENTS = buildMenuFile(
  "Reference",
  [
    { switch: "Aim", id: "aim" },
    { choice: "Mode", id: "mode", options: ["A", "B", "C"], look: "segments" },
  ],
  { listEnds: "stop" },
);
const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_LEFT",
  "PS5_UP",
  "PS5_CROSS",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for segments", () => {
  checkFrames(SEGMENTS, STEPS);
});
