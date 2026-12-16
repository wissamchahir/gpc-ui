import assert from "node:assert/strict";
import { test } from "node:test";
import { ACTION_TYPE_CODEC } from "../../../../src/settings/translation/codecs/action-type.ts";
import { edit } from "../edit.ts";

test("a missing type reads as custom", () => {
  assert.deepEqual(ACTION_TYPE_CODEC.read({ action: "Boost", id: "boost" }), {});
});

test("reset and close read as their name", () => {
  assert.deepEqual(ACTION_TYPE_CODEC.read({ action: "Reset", do: "reset" }), { do: "reset" });
});

test("reset removes the identifier", () => {
  assert.deepEqual(edit("action", { action: "Boost", id: "boost" }, { do: "reset" }), {
    action: "Boost",
    do: "reset",
  });
});

test("custom creates an identifier from the name", () => {
  assert.deepEqual(edit("action", { action: "Boost", do: "close" }, { do: undefined }), {
    action: "Boost",
    id: "boost",
  });
});

test("custom creates an identifier that is not taken", () => {
  assert.deepEqual(edit("action", { action: "Rapid fire", do: "close" }, { do: undefined }), {
    action: "Rapid fire",
    id: "rapid_fire_2",
  });
});

test("custom falls back to action when the name is empty", () => {
  assert.equal(edit("action", { action: "", do: "close" }, { do: undefined })["id"], "action");
});

test("custom keeps the identifier it has", () => {
  assert.deepEqual(edit("action", { action: "Boost", id: "boost_1" }, { do: undefined }), {
    action: "Boost",
    id: "boost_1",
  });
});
