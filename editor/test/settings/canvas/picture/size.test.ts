import assert from "node:assert/strict";
import { test } from "node:test";
import { fitImage } from "../../../../src/settings/canvas/picture/size.ts";

test("large images fit the display while keeping their proportions", () => {
  assert.deepEqual(fitImage({ width: 800, height: 200 }), { width: 128, height: 32 });
  assert.deepEqual(fitImage({ width: 200, height: 400 }), { width: 32, height: 64 });
  assert.deepEqual(fitImage({ width: 4096, height: 1 }), { width: 128, height: 1 });
});

test("small pictures keep their original pixels", () => {
  assert.deepEqual(fitImage({ width: 9, height: 6 }), { width: 9, height: 6 });
});
