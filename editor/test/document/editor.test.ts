import assert from "node:assert/strict";
import { test } from "node:test";
import { createEditorState, reduceEditor, selectedPath } from "../../src/document/editor.ts";
import { collectIdentifiers } from "../../src/document/identifiers.ts";
import { readAt } from "../../src/document/path.ts";
import { SAMPLE_FILE } from "../fixture.ts";

const SWITCH_PATH = ["menu", "items", 0, "items", 0];

test("rename updates the setting identifier, the code and the status screen", () => {
  const state = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "rename",
    path: SWITCH_PATH,
    name: "Burst fire",
    at: 0,
  });
  const file = state.history.present;
  assert.equal(readAt(file, [...SWITCH_PATH, "id"]), "burst_fire");
  assert.deepEqual(file["code"], ["if (setting[BURST_FIRE]) {", "}"]);
  assert.deepEqual(readAt(file, ["status", "show"]), ["burst_fire"]);
});

test("add-item inserts after the selected item and selects it as added", () => {
  const selected = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "select",
    path: SWITCH_PATH,
  });
  const state = reduceEditor(selected, {
    kind: "add-item",
    key: "switch",
    point: { container: ["menu", "items", 0, "items"], index: 1 },
  });
  assert.equal(state.selection.kind, "added");
  assert.deepEqual(selectedPath(state.selection), ["menu", "items", 0, "items", 1]);
  assert.equal(readAt(state.history.present, ["menu", "items", 0, "items", 1, "id"]), "switch");
});

test("duplicate gives the copy unique identifiers", () => {
  const state = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "duplicate",
    path: ["menu", "items", 1],
  });
  const identifiers = [...collectIdentifiers(state.history.present)];
  assert.equal(new Set(identifiers).size, identifiers.length);
  assert.ok(identifiers.includes("aim_assist_2"));
});

test("remove clears the selection of the removed item", () => {
  const selected = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "select",
    path: SWITCH_PATH,
  });
  const state = reduceEditor(selected, { kind: "remove", path: ["menu", "items", 0] });
  assert.equal(state.selection.kind, "none");
});

test("move reorders items within their list", () => {
  const state = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "move",
    path: SWITCH_PATH,
    to: 1,
  });
  assert.equal(readAt(state.history.present, ["menu", "items", 0, "items", 1, "id"]), "rapid_fire");
});

test("undo restores the file before the last edit", () => {
  const removed = reduceEditor(createEditorState(SAMPLE_FILE), {
    kind: "remove",
    path: ["menu", "items", 0],
  });
  assert.equal(reduceEditor(removed, { kind: "undo" }).history.present, SAMPLE_FILE);
});
