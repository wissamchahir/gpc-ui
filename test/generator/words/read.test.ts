import assert from "node:assert/strict";
import { test } from "node:test";
import { collectOverflows } from "../../collect-overflows.ts";

test("words: a word too long for its button reports its length", () => {
  const word = "Switched on now";
  const overflows = collectOverflows({
    name: "Words",
    words: { yes: word },
    menu: { items: [{ switch: "Burst", id: "burst" }] },
  });
  assert.deepEqual(
    overflows.map(({ key, length }) => [key, length]),
    [["yes", word.length]],
  );
});
