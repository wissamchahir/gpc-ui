import { DEFAULT_ROLL_MILLISECONDS } from "gpc-ui/generator/menu/limits.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { ROLL_CODEC } from "../../../../src/settings/translation/codecs/roll.ts";
import { edit } from "../edit.ts";

test("true reads as the default duration", () => {
  assert.deepEqual(ROLL_CODEC.read({ roll: true }), { roll: DEFAULT_ROLL_MILLISECONDS });
});

test("false and a missing key read as empty", () => {
  assert.deepEqual(ROLL_CODEC.read({ roll: false }), {});
  assert.deepEqual(ROLL_CODEC.read({}), {});
});

test("a number reads as it is", () => {
  assert.deepEqual(ROLL_CODEC.read({ roll: 400 }), { roll: 400 });
});

test("a duration is stored as a number", () => {
  assert.deepEqual(edit("text", { text: "T", body: "B" }, { roll: 400 }), {
    text: "T",
    body: "B",
    roll: 400,
  });
});

test("clearing the duration removes the key", () => {
  assert.deepEqual(edit("text", { text: "T", body: "B", roll: true }, { roll: undefined }), {
    text: "T",
    body: "B",
  });
});
