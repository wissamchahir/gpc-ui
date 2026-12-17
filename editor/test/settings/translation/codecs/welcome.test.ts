import assert from "node:assert/strict";
import { test } from "node:test";
import { readValues } from "../../../../src/settings/translation/read-values.ts";
import { edit } from "../edit.ts";

test("an empty Welcome waits for Select", () => {
  assert.deepEqual(readValues("welcome", { parts: [] }), { parts: [], wait: true });
});

test("setting a timer keeps the parts", () => {
  assert.deepEqual(edit("welcome", { parts: [] }, { wait: false }), {
    parts: [],
    wait: false,
    seconds: 5,
  });
});

test("waiting for Select clears the timer", () => {
  assert.deepEqual(edit("welcome", { seconds: 3 }, { wait: true }), { wait: true });
});

test("a duration alone shows the timer", () => {
  assert.deepEqual(readValues("welcome", { seconds: 3 }), { wait: false, seconds: 3 });
});

test("the timer shows the same limits and defaults as the script", () => {
  assert.deepEqual(readValues("welcome", { seconds: 90 }), { wait: false, seconds: 60 });
  assert.deepEqual(readValues("welcome", { seconds: -1 }), { wait: true });
  assert.deepEqual(readValues("welcome", { seconds: "long", wait: false }), {
    wait: false,
    seconds: 5,
  });
});
