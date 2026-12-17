import assert from "node:assert/strict";
import { test } from "node:test";
import { placePart } from "../../../src/generator/canvas/place.ts";

const TEXT = "ABCDEFGHIJKLMNOPQRST";

for (const [font, width, height, length] of [
  ["small", 7, 10, 18],
  ["medium", 11, 18, 11],
  ["large", 16, 26, 8],
] as const) {
  test(`the ${font} font keeps every whole character that fits`, () => {
    const given = { kind: "text", x: 127, y: 63, text: TEXT, font, invert: true } as const;
    const { part, bounds, notes } = placePart(given);
    const x = 128 - length * width;
    const y = 64 - height;
    assert.deepEqual(part, { ...given, x, y, text: TEXT.slice(0, length) });
    assert.deepEqual(bounds, { x, y, width: length * width, height });
    assert.deepEqual(
      notes.map((note) => note.path),
      [["x"], ["y"], ["text"]],
    );
  });
}

test("a picture crops to the canvas and keeps the original rows intact", () => {
  const pixels = Array<string>(65).fill("#".repeat(129));
  const { part, bounds } = placePart({ kind: "picture", x: 4, y: 3, pixels });
  assert.deepEqual(bounds, { x: 0, y: 0, width: 128, height: 64 });
  assert.equal(part.kind, "picture");
  assert.deepEqual(part.pixels, Array<string>(64).fill("#".repeat(128)));
  assert.equal(pixels.length, 65);
  assert.equal(pixels[0]?.length, 129);
});

test("a box keeps at least one pixel and rounds to the nearest pixel", () => {
  const { bounds } = placePart({
    kind: "box",
    x: 4.7,
    y: 70,
    width: -1,
    height: 6.4,
    filled: false,
  });
  assert.deepEqual(bounds, { x: 5, y: 58, width: 1, height: 6 });
});

test("a line includes both endpoints even when drawn backwards", () => {
  const { part, bounds } = placePart({ kind: "line", x: 128, y: 72, toX: 3, toY: -1 });
  assert.deepEqual(part, { kind: "line", x: 127, y: 63, toX: 3, toY: 0 });
  assert.deepEqual(bounds, { x: 3, y: 0, width: 125, height: 64 });
});

test("a circle fits its center and both edges inside the screen", () => {
  const { part, bounds } = placePart({ kind: "circle", x: 128, y: 0, radius: 100, filled: true });
  assert.deepEqual(part, { kind: "circle", x: 96, y: 31, radius: 31, filled: true });
  assert.deepEqual(bounds, { x: 65, y: 0, width: 63, height: 63 });
});
