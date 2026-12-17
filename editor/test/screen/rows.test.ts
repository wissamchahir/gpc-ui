import assert from "node:assert/strict";
import { test } from "node:test";
import { listRows, locate } from "../../src/screen/rows.ts";
import { SAMPLE_FILE } from "../fixture.ts";

test("listRows shows the items of a header on the same screen", () => {
  assert.deepEqual(listRows(SAMPLE_FILE, ["menu", "items"]), [
    ["menu", "items", 0],
    ["menu", "items", 0, "items", 0],
    ["menu", "items", 0, "items", 1],
    ["menu", "items", 1],
  ]);
});

test("locate finds the cursor of an item inside a sub-menu", () => {
  assert.deepEqual(locate(SAMPLE_FILE, ["menu", "items", 1, "items", 1]), {
    container: ["menu", "items", 1, "items"],
    cursor: [3, 1],
  });
});

test("locate starts at the root menu without a selection", () => {
  assert.deepEqual(locate(SAMPLE_FILE, null), { container: ["menu", "items"], cursor: [] });
});

test("locate finds the cursor of an item on the first page of tabs", () => {
  const file = {
    name: "Tabs",
    menu: {
      items: [
        { switch: "First", id: "first" },
        { tabs: "Tabs", pages: [{ title: "One", items: [{ switch: "Second", id: "second" }] }] },
      ],
    },
  };
  assert.deepEqual(locate(file, ["menu", "items", 1, "pages", 0, "items", 0]), {
    container: ["menu", "items", 1, "pages", 0, "items"],
    cursor: [1, 0],
  });
});
