import assert from "node:assert/strict";
import { test } from "node:test";
import {
  centerPixels,
  createDarkPixels,
  cropPixels,
  hasNoLitPixel,
  invertPixels,
  isLitPixel,
  locatePixel,
  paintLine,
  paintPixel,
} from "../../../src/design-system/pixel-field/pixels.ts";

test("dark pixels fill the size", () => {
  assert.deepEqual(createDarkPixels({ width: 3, height: 2 }), ["...", "..."]);
});

test("inverting swaps lit and dark pixels", () => {
  assert.deepEqual(invertPixels(["#..", ".#."]), [".##", "#.#"]);
});

test("pixels with no lit pixel are empty", () => {
  assert.equal(hasNoLitPixel(["...", "..."]), true);
  assert.equal(hasNoLitPixel(["...", ".#."]), false);
});

test("a lit pixel is found by its cell", () => {
  assert.equal(isLitPixel(["#.."], { x: 0, y: 0 }), true);
  assert.equal(isLitPixel(["#.."], { x: 1, y: 0 }), false);
  assert.equal(isLitPixel(["#.."], { x: 0, y: 5 }), false);
});

test("painting returns new pixels", () => {
  const pixels = ["...", "..."];
  assert.deepEqual(paintPixel(pixels, { x: 1, y: 1 }, "#"), ["...", ".#."]);
  assert.deepEqual(pixels, ["...", "..."]);
});

test("painting a pixel that already has the value returns the same pixels", () => {
  const pixels = ["#.."];
  assert.equal(paintPixel(pixels, { x: 0, y: 0 }, "#"), pixels);
});

test("painting outside the rows returns the same pixels", () => {
  const pixels = ["..."];
  assert.equal(paintPixel(pixels, { x: 0, y: 3 }, "#"), pixels);
});

const BOX = { left: 10, top: 20, width: 100, height: 50 };
const SIZE = { width: 10, height: 5 };

test("a point inside the box maps to its cell", () => {
  assert.deepEqual(locatePixel({ x: 35, y: 45 }, BOX, SIZE), { x: 2, y: 2 });
});

test("a point outside the box maps to the nearest edge cell", () => {
  assert.deepEqual(locatePixel({ x: 0, y: 0 }, BOX, SIZE), { x: 0, y: 0 });
  assert.deepEqual(locatePixel({ x: 500, y: 500 }, BOX, SIZE), { x: 9, y: 4 });
});

test("a line paints every cell between its ends", () => {
  assert.deepEqual(paintLine(["....."], { x: 0, y: 0 }, { x: 4, y: 0 }, "#"), ["#####"]);
});

test("a line of one cell paints that cell", () => {
  assert.deepEqual(paintLine(["..."], { x: 1, y: 0 }, { x: 1, y: 0 }, "#"), [".#."]);
});

test("a small picture sits in the middle of the canvas", () => {
  assert.deepEqual(centerPixels(["#"], { width: 3, height: 3 }), ["...", ".#.", "..."]);
});

test("cropping keeps only the lit area", () => {
  assert.deepEqual(cropPixels(["....", ".#..", "..#.", "...."]), ["#.", ".#"]);
});

test("cropping a dark picture leaves nothing", () => {
  assert.deepEqual(cropPixels(["...", "..."]), []);
});

test("a centered picture crops back to itself", () => {
  const picture = [".##.", "#..#"];
  assert.deepEqual(cropPixels(centerPixels(picture, { width: 128, height: 64 })), picture);
});
