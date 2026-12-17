import assert from "node:assert/strict";
import { test } from "node:test";
import { placePart } from "gpc-ui/generator/canvas/place.ts";
import { movePart } from "../../src/canvas/move.ts";
import { readParts } from "../../src/canvas/selection.ts";
import { SAMPLE_FILE } from "../fixture.ts";

test("moving a reversed line to either corner preserves both endpoints", () => {
  const line = placePart({ kind: "line", x: 30, y: 8, toX: 10, toY: 18 });
  assert.deepEqual(movePart(line, { x: -200, y: -200 }), { x: 20, y: 0, toX: 0, toY: 10 });
  assert.deepEqual(movePart(line, { x: 200, y: 200 }), { x: 127, y: 53, toX: 107, toY: 63 });
});

test("moving a circle keeps its entire diameter on screen", () => {
  const circle = placePart({ kind: "circle", x: 50, y: 30, radius: 12, filled: false });
  assert.deepEqual(movePart(circle, { x: 1000, y: -1000 }), { x: 115, y: 12 });
});

test("moving a value reserves its longest setting option", () => {
  const placement = readParts(SAMPLE_FILE, "status").entries[0]?.placement;
  assert.ok(placement);
  assert.deepEqual(movePart(placement, { x: 128, y: 64 }), { x: 107, y: 54 });
});
