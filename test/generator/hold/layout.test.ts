import assert from "node:assert/strict";
import { test } from "node:test";
import { captureLastStep, checkFrames, findFirstDifference, readFrame } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const HOLD_STYLES = ["line", "row", "screen", "frame"] as const;

const buildHoldFile = (style: string) =>
  buildMenuFile(
    "Hold",
    [
      { switch: "Rapid fire", id: "rapid" },
      { action: "Reset all", do: "reset", hold: true, drawing: { progress: { style } } },
    ],
    { listEnds: "stop" },
  );

const HOLDING: readonly Step[] = ["PS5_DOWN", { press: "PS5_CROSS" }, 200, 200, 200];

const captureMidway = (style: string) => captureLastStep(buildHoldFile(style), HOLDING)[0];

test("the stripped script draws the same frames for every hold look", () => {
  for (const style of HOLD_STYLES)
    checkFrames(buildHoldFile(style), [...HOLDING, 300, { release: "PS5_CROSS" }, 20]);
});

test("each hold look draws something different part way", () => {
  const frames = HOLD_STYLES.map(captureMidway);
  for (let firstIndex = 0; firstIndex < frames.length; firstIndex++)
    for (let secondIndex = firstIndex + 1; secondIndex < frames.length; secondIndex++) {
      assert.notEqual(
        findFirstDifference([readFrame(frames, firstIndex)], [readFrame(frames, secondIndex)]),
        null,
        `look ${firstIndex} and ${secondIndex}`,
      );
    }
});

test("the screen look fills the top left corner, above the row", () => {
  assert.equal(captureMidway("screen")[0], 1);
  assert.equal(captureMidway("line")[0], 0);
});
