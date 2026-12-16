import assert from "node:assert/strict";
import { test } from "node:test";
import { readWord, writeWord } from "../../../../src/settings/fields/wording/words.ts";

test("writes and reads a top-level word", () => {
  const words = writeWord({}, { group: null, key: "yes" }, "Sure");
  assert.deepEqual(words, { yes: "Sure" });
  assert.equal(readWord(words, { group: null, key: "yes" }), "Sure");
});

test("writes a grouped word and removes the group when it empties", () => {
  const words = writeWord({}, { group: "hints", key: "open" }, "Go");
  assert.deepEqual(words, { hints: { open: "Go" } });
  assert.deepEqual(writeWord(words, { group: "hints", key: "open" }, ""), {});
});

test("reads a missing word as empty", () => {
  assert.equal(readWord({}, { group: "hints", key: "open" }), "");
});
