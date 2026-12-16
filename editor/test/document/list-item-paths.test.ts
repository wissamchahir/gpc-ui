import assert from "node:assert/strict";
import { test } from "node:test";
import { listItemPaths } from "../../src/document/list-item-paths.ts";
import { SAMPLE_FILE } from "../fixture.ts";

test("listItemPaths lists every nested item in order", () => {
  assert.deepEqual(listItemPaths(SAMPLE_FILE), [
    ["menu", "items", 0],
    ["menu", "items", 0, "items", 0],
    ["menu", "items", 0, "items", 1],
    ["menu", "items", 1],
    ["menu", "items", 1, "items", 0],
    ["menu", "items", 1, "items", 1],
  ]);
});
