import assert from "node:assert/strict";
import { test } from "node:test";
import { pickPart } from "../../src/canvas/pick.ts";
import { readParts } from "../../src/canvas/selection.ts";
import { EMPTY_FILE } from "../../src/document/menu-file.ts";

test("the topmost part wins only inside its measured box", () => {
  const parts = [
    { kind: "box", width: 64, height: 32 },
    { kind: "unknown" },
    { kind: "text", text: "A" },
  ];
  const { entries } = readParts({ ...EMPTY_FILE, welcome: { parts } }, "welcome");
  assert.equal(pickPart(entries, { x: 6, y: 9 }), entries[2]);
  assert.equal(pickPart(entries, { x: 7, y: 9 }), entries[0]);
  assert.equal(pickPart(entries, { x: 64, y: 9 }), null);
});
