import assert from "node:assert/strict";
import { test } from "node:test";
import { captureFrame } from "../zen-input.ts";
import { CROSS, readPixel, startZen } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const ROW_TOP = 12;

const HOLD_FILE = buildMenuFile(
  "Hold",
  [
    {
      action: "Reset to defaults",
      do: "reset",
      hold: true,
      drawing: { progress: { height: 0, align: "left" } },
    },
    { switch: "Rapid fire", id: "rapid" },
  ],
  { listEnds: "stop" },
);

function captureHoldRow(): Uint8Array {
  const zen = startZen(HOLD_FILE);
  zen.press(CROSS);
  zen.run(20);
  zen.run(400);
  return captureFrame(zen);
}

test("the label stays readable under a full-row fill", () => {
  const frame = captureHoldRow();
  const countTexture = (from: number, to: number) => {
    let changes = 0;
    for (let y = ROW_TOP; y < 22; y++)
      for (let x = from + 1; x < to; x++)
        if (readPixel(frame, x, y) !== readPixel(frame, x - 1, y)) changes++;
    return changes;
  };
  assert.ok(countTexture(4, 40) > 20, "the label under the fill is drawn");
});

test("the fill ends in one straight edge across the row, text included", () => {
  const frame = captureHoldRow();
  const edge = frame.indexOf(1, ROW_TOP * SCREEN_WIDTH) - ROW_TOP * SCREEN_WIDTH;
  for (let y = ROW_TOP; y < 24; y++) {
    assert.equal(readPixel(frame, edge - 1, y), 0, `row ${y} is filled up to the edge`);
    assert.equal(readPixel(frame, edge, y), 1, `row ${y} is not filled past the edge`);
  }
});
