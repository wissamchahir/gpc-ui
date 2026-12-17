import assert from "node:assert/strict";
import { test } from "node:test";
import { readMenu } from "gpc-ui/generator/menu/read.ts";
import { insertPart } from "../../src/canvas/insert.ts";
import { readParts } from "../../src/canvas/selection.ts";
import { TEMPLATES } from "../../src/canvas/templates.ts";
import { EMPTY_FILE } from "../../src/document/menu-file.ts";
import { readAt } from "../../src/document/path.ts";
import { SAMPLE_FILE } from "../fixture.ts";

test("parts fill free space without covering the widest live readings", () => {
  let file = SAMPLE_FILE;
  for (const { kind } of Object.values(TEMPLATES)) {
    const insertion = insertPart(file, "status", kind);
    assert.ok(insertion);
    file = insertion.file;
  }
  const screen = readMenu(file).status;
  assert.ok(screen);
  assert.deepEqual(screen.notes, []);
  const pixels = new Set<number>();
  for (const entry of readParts(file, "status").entries) {
    assert.ok(entry.placement);
    const { x, y, width, height } = entry.placement.bounds;
    for (let row = y; row < y + height; row++)
      for (let column = x; column < x + width; column++) {
        const pixel = row * 128 + column;
        assert.ok(!pixels.has(pixel));
        pixels.add(pixel);
      }
  }
});

test("a new part can still go on top when a screen is full", () => {
  const file = { ...EMPTY_FILE, welcome: { parts: [{ kind: "box", width: 128, height: 64 }] } };
  const added = insertPart(file, "welcome", "value");
  assert.ok(added);
  assert.deepEqual(readAt(added.file, added.path), {
    kind: "value",
    source: "script",
    x: 32,
    y: 27,
    font: "small",
    invert: false,
  });
});
