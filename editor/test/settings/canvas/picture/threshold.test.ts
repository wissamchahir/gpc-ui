import assert from "node:assert/strict";
import { test } from "node:test";
import { thresholdImage } from "../../../../src/settings/canvas/picture/threshold.ts";

test("the threshold includes equal brightness and preserves dark borders", () => {
  const image = {
    width: 2,
    height: 2,
    data: Uint8ClampedArray.of(
      127,
      127,
      127,
      255,
      128,
      128,
      128,
      255,
      0,
      0,
      0,
      255,
      100,
      100,
      100,
      255,
    ),
  };
  assert.deepEqual(thresholdImage(image, 128), [".#", ".."]);
  assert.deepEqual(thresholdImage(image, 100), ["##", ".#"]);
});

test("transparent pixels blend into the dark display", () => {
  const image = {
    width: 3,
    height: 1,
    data: Uint8ClampedArray.of(255, 255, 255, 0, 255, 255, 255, 127, 255, 255, 255, 128),
  };
  assert.deepEqual(thresholdImage(image, 128), ["..#"]);
});

test("green contributes more light than red or blue", () => {
  const image = {
    width: 3,
    height: 1,
    data: Uint8ClampedArray.of(255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255),
  };
  assert.deepEqual(thresholdImage(image, 128), [".#."]);
});
