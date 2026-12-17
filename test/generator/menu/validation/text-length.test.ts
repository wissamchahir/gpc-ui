import { test } from "node:test";
import assert from "node:assert/strict";
import { LINE_CHARACTERS } from "../../../../src/generator/menu/limits.ts";
import { collectOverflows } from "../../../collect-overflows.ts";

const LONG_TITLE = "Rapid fire and anti-recoil";

test("text length: a too long title reports its length and limit", () => {
  const overflows = collectOverflows({
    name: "Length",
    menu: {
      title: "MENU",
      items: [{ menu: LONG_TITLE, title: LONG_TITLE, items: [{ switch: "Burst", id: "burst" }] }],
    },
  });
  assert.deepEqual(
    overflows.filter(({ key }) => key === "title"),
    [{ key: "title", length: LONG_TITLE.length, limit: LINE_CHARACTERS }],
  );
});
