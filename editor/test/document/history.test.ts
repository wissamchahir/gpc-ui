import assert from "node:assert/strict";
import { test } from "node:test";
import { createHistory, record, redo, undo } from "../../src/document/history.ts";
import type { MenuFile } from "../../src/document/menu-file.ts";

const createFile = (name: string): MenuFile => ({ name, menu: { title: "MENU", items: [] } });

test("record merges edits with the same key within the merge window", () => {
  const first = record(createHistory(createFile("A")), createFile("B"), {
    key: "name",
    timestamp: 0,
  });
  const second = record(first, createFile("C"), { key: "name", timestamp: 500 });
  assert.equal(second.past.length, 1);
  assert.equal(undo(second).present["name"], "A");
});

test("record keeps edits apart after the merge window", () => {
  const first = record(createHistory(createFile("A")), createFile("B"), {
    key: "name",
    timestamp: 0,
  });
  const second = record(first, createFile("C"), { key: "name", timestamp: 900 });
  assert.equal(second.past.length, 2);
});

test("redo restores an undone edit", () => {
  const history = record(createHistory(createFile("A")), createFile("B"), null);
  assert.equal(redo(undo(history)).present["name"], "B");
});
