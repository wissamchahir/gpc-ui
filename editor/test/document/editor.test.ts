import assert from "node:assert/strict";
import { test } from "node:test";
import { createEditorState, readSelectedPath, reduceEditor } from "../../src/document/editor.ts";
import { SAMPLE_FILE, SWITCH_PATH } from "../fixture.ts";

const REMOVED_PATH = ["menu", "items", 0];

const selectSwitch = () =>
  reduceEditor(createEditorState(SAMPLE_FILE), { kind: "select", path: SWITCH_PATH });

test("add-item selects the new item as added", () => {
  const state = reduceEditor(selectSwitch(), {
    kind: "add-item",
    key: "switch",
    point: { container: ["menu", "items", 0, "items"], index: 1 },
  });
  assert.equal(state.selection.kind, "added");
});

test("add-item selects the path of the new item", () => {
  const state = reduceEditor(selectSwitch(), {
    kind: "add-item",
    key: "switch",
    point: { container: ["menu", "items", 0, "items"], index: 1 },
  });
  assert.deepEqual(readSelectedPath(state.selection), ["menu", "items", 0, "items", 1]);
});

test("remove clears the selection of the removed item", () => {
  const state = reduceEditor(selectSwitch(), { kind: "remove", path: REMOVED_PATH });
  assert.equal(state.selection.kind, "none");
});

test("a failed edit leaves the state as it was", () => {
  const state = createEditorState(SAMPLE_FILE);
  assert.equal(reduceEditor(state, { kind: "remove", path: ["menu"] }), state);
});

test("undo restores the file before the last edit", () => {
  const removed = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "remove",
    path: REMOVED_PATH,
  });
  assert.equal(reduceEditor(removed, { kind: "undo" }).history.present, SAMPLE_FILE);
});
