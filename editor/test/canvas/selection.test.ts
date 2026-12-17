import assert from "node:assert/strict";
import { test } from "node:test";
import { findCanvas } from "../../src/canvas/selection.ts";
import { SAMPLE_FILE } from "../fixture.ts";

test("a skipped part leaves the next part at its document index", () => {
  const file = {
    ...SAMPLE_FILE,
    splash: {
      parts: [
        { kind: "value", source: "setting", setting: "missing" },
        { kind: "text", x: 127, text: "AB" },
      ],
    },
  };
  const canvas = findCanvas(file, ["splash", "parts", 1]);
  assert.equal(canvas?.entries[0]?.placement, null);
  assert.deepEqual(canvas?.selected?.placement?.bounds, { x: 114, y: 0, width: 14, height: 10 });
  assert.deepEqual(
    canvas?.selected?.notes.map(({ path }) => path),
    [["x"]],
  );
});

test("a blank text field stays editable until it has characters", () => {
  const file = { ...SAMPLE_FILE, status: { parts: [{ kind: "text", text: "" }] } };
  const selected = findCanvas(file, ["status", "parts", 0])?.selected;
  assert.equal(selected?.given?.kind, "text");
  assert.equal(selected?.placement, null);
  assert.deepEqual(
    selected?.notes.map(({ path }) => path),
    [["text"]],
  );
});
