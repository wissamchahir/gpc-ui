import assert from "node:assert/strict";
import { test } from "node:test";
import { edit } from "../edit.ts";

test("a string saved reads as its value", () => {
  assert.equal(edit("script", {}, { saved: "screen" })["saved"], "screen");
});

test("an object saved keeps its other keys when the show changes", () => {
  assert.deepEqual(
    edit("script", { saved: { show: "screen", text: "Done" } }, { saved: "none" })["saved"],
    { show: "none", text: "Done" },
  );
});

test("an object saved loses the show at the default", () => {
  assert.deepEqual(
    edit("script", { saved: { show: "screen", text: "Done" } }, { saved: undefined })["saved"],
    { text: "Done" },
  );
});

test("an empty object saved is removed", () => {
  assert.equal(
    edit("script", { saved: { show: "screen" } }, { saved: undefined })["saved"],
    undefined,
  );
});

test("an object toast writes bar explicitly because the object default is full", () => {
  assert.deepEqual(
    edit("script", { toast: { look: "full", anchor: "top" } }, { toast: undefined })["toast"],
    { look: "bar", anchor: "top" },
  );
});

test("a string toast is removed at the default", () => {
  assert.equal(edit("script", { toast: "top" }, { toast: undefined })["toast"], undefined);
});
