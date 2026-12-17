import assert from "node:assert/strict";
import { test } from "node:test";
import { readParts } from "../../src/canvas/selection.ts";
import { createEditorState, readSelectedPath, reduceEditor } from "../../src/document/editor.ts";
import { readAt } from "../../src/document/path.ts";
import { SAMPLE_FILE, SWITCH_PATH } from "../fixture.ts";
import { REFERENCE_FILE } from "../reference-file.ts";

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

const SET_TIMESTAMP = 1000;
const MERGE_TIMESTAMP = 1100;
const LATE_TIMESTAMP = 5000;

const setLook = (state: ReturnType<typeof selectSwitch>, look: string, timestamp: number) =>
  reduceEditor(state, {
    kind: "set-options",
    path: SWITCH_PATH,
    changes: { look, on: undefined },
    timestamp,
  });

test("set-options changes several keys in one history entry", () => {
  const state = setLook(selectSwitch(), "toggle", SET_TIMESTAMP);
  assert.equal(state.history.past.length, 1);
  assert.deepEqual(readAt(state.history.present, SWITCH_PATH), {
    switch: "Rapid fire",
    id: "rapid_fire",
    look: "toggle",
  });
});

test("set-options merges quick edits of the same keys", () => {
  const first = setLook(selectSwitch(), "toggle", SET_TIMESTAMP);
  const second = setLook(first, "dot", MERGE_TIMESTAMP);
  assert.equal(second.history.past.length, 1);
});

test("set-options keeps slow edits apart", () => {
  const first = setLook(selectSwitch(), "toggle", SET_TIMESTAMP);
  const second = setLook(first, "dot", LATE_TIMESTAMP);
  assert.equal(second.history.past.length, 2);
});

test("set-options undoes in one step", () => {
  const state = setLook(selectSwitch(), "toggle", SET_TIMESTAMP);
  assert.equal(reduceEditor(state, { kind: "undo" }).history.present, SAMPLE_FILE);
});

test("set-reference sets the key and the identifier in one history entry", () => {
  const state = reduceEditor(
    reduceEditor(createEditorState(REFERENCE_FILE), { kind: "select", path: ["menu", "items", 1] }),
    {
      kind: "set-reference",
      path: ["menu"],
      key: "dashboard",
      target: ["menu", "items", 1],
      changes: {},
      timestamp: SET_TIMESTAMP,
    },
  );
  assert.equal(state.history.past.length, 1);
  assert.equal(readAt(state.history.present, ["menu", "dashboard"]), "match_stats_2");
  assert.equal(readAt(state.history.present, ["menu", "items", 1, "id"]), "match_stats_2");
});

test("set-reference undoes the key and the identifier together", () => {
  const state = reduceEditor(createEditorState(REFERENCE_FILE), {
    kind: "set-reference",
    path: ["menu"],
    key: "dashboard",
    target: ["menu", "items", 1],
    changes: {},
    timestamp: SET_TIMESTAMP,
  });
  assert.equal(reduceEditor(state, { kind: "undo" }).history.present, REFERENCE_FILE);
});

test("set-reference applies the changes in the same history entry", () => {
  const state = reduceEditor(createEditorState(REFERENCE_FILE), {
    kind: "set-reference",
    path: ["menu"],
    key: "dashboard",
    target: ["menu", "items", 1],
    changes: { title: undefined },
    timestamp: SET_TIMESTAMP,
  });
  assert.equal(state.history.past.length, 1);
  assert.equal(readAt(state.history.present, ["menu", "title"]), undefined);
});

test("undoing a new part keeps its screen selected and redo restores the part", () => {
  const added = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "add-part",
    screen: "status",
    key: "circle",
  });
  const undone = reduceEditor(added, { kind: "undo" });
  assert.deepEqual(readSelectedPath(undone.selection), ["status"]);
  assert.deepEqual(undone.history.present, SAMPLE_FILE);
  assert.deepEqual(reduceEditor(undone, { kind: "redo" }).history.present, added.history.present);
});

test("moving and deleting a part use the same history as the menu", () => {
  const added = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "add-part",
    screen: "status",
    key: "circle",
  });
  const path = ["status", "parts", 0];
  const moved = reduceEditor(added, { kind: "move", path: ["status", "parts", 1], to: 0 });
  assert.deepEqual(readSelectedPath(moved.selection), path);
  assert.equal(readAt(moved.history.present, [...path, "kind"]), "circle");
  const removed = reduceEditor(moved, { kind: "remove", path });
  assert.deepEqual(readSelectedPath(removed.selection), ["status"]);
  assert.deepEqual(removed.history.present, SAMPLE_FILE);
  assert.deepEqual(reduceEditor(removed, { kind: "undo" }).history.present, moved.history.present);
});

test("one undo reverses one drag and keeps the previous nudge", () => {
  const path = ["status", "parts", 0];
  const state = reduceEditor(createEditorState(SAMPLE_FILE), { kind: "select", path });
  const placement = readParts(SAMPLE_FILE, "status").entries[0]?.placement;
  assert.ok(placement);
  const move = { kind: "move-part", path, placement } as const;
  const nudged = reduceEditor(state, { ...move, gesture: null, distance: { x: 1, y: 0 } });
  const first = reduceEditor(nudged, { ...move, gesture: 50, distance: { x: 3, y: 10 } });
  const last = reduceEditor(first, { ...move, gesture: 50, distance: { x: 40, y: 15 } });
  const undone = reduceEditor(last, { kind: "undo" });
  assert.deepEqual(undone.history.present, nudged.history.present);
  assert.deepEqual(reduceEditor(undone, { kind: "redo" }).history.present, last.history.present);
});

test("undoing a new canvas clears the selection when the file turns the screen off", () => {
  const state = createEditorState({ ...SAMPLE_FILE, status: false });
  const added = reduceEditor(state, { kind: "add-screen", key: "status" });
  const undone = reduceEditor(added, { kind: "undo" });
  assert.equal(readSelectedPath(undone.selection), null);
  assert.equal(undone.history.present["status"], false);
});
