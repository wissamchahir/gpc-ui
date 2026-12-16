import assert from "node:assert/strict";
import { test } from "node:test";
import { INFO_LOOK_CODEC } from "../../../../src/settings/translation/codecs/info-look.ts";
import { edit, readEdited } from "../edit.ts";

const NODE = { info: "Battery", value: "battery" };

test("a bar reads as the bar look with its ends as the range", () => {
  assert.deepEqual(INFO_LOOK_CODEC.read({ ...NODE, bar: [10, 90] }), {
    look: "bar",
    minimum: 10,
    maximum: 90,
  });
});

test("onOff reads as the on or off look", () => {
  assert.deepEqual(INFO_LOOK_CODEC.read({ ...NODE, onOff: true }), {
    minimum: undefined,
    maximum: undefined,
    look: "onOff",
  });
});

test("the bar look writes a bar with the default ends", () => {
  assert.deepEqual(edit("info", NODE, { look: "bar" }), { ...NODE, bar: [0, 100] });
});

test("the bar look moves the range into the bar", () => {
  assert.deepEqual(edit("info", { ...NODE, minimum: 5, maximum: 50 }, { look: "bar" }), {
    ...NODE,
    bar: [5, 50],
  });
});

test("the range of a bar is written to the bar", () => {
  assert.deepEqual(edit("info", { ...NODE, bar: [0, 100] }, { minimum: 20, maximum: 80 }), {
    ...NODE,
    bar: [20, 80],
  });
});

test("the bar look removes the unit", () => {
  assert.deepEqual(edit("info", { ...NODE, unit: "%" }, { look: "bar" }), {
    ...NODE,
    bar: [0, 100],
  });
});

test("a unit is not stored on a bar", () => {
  assert.deepEqual(edit("info", { ...NODE, bar: [0, 100] }, { unit: "%" }), {
    ...NODE,
    bar: [0, 100],
  });
});

test("the on or off look drops the range and the unit", () => {
  assert.deepEqual(
    edit("info", { ...NODE, minimum: 0, maximum: 9, unit: "x" }, { look: "onOff" }),
    { ...NODE, onOff: true },
  );
});

test("leaving the bar look keeps the ends as the range", () => {
  assert.deepEqual(edit("info", { ...NODE, bar: [5, 50] }, { look: "big" }), {
    ...NODE,
    look: "big",
    minimum: 5,
    maximum: 50,
  });
});

test("the plain look removes the look key", () => {
  assert.deepEqual(edit("info", { ...NODE, look: "graph" }, { look: undefined }), NODE);
});

test("leaving the graph look clears its samples and interval", () => {
  assert.deepEqual(
    edit("info", { ...NODE, look: "graph", samples: 16, every: 100 }, { look: "big" }),
    { ...NODE, look: "big" },
  );
});

test("each look survives a round trip", () => {
  for (const look of ["big", "bar", "graph", "onOff"])
    assert.equal(readEdited("info", NODE, { look })["look"], look);
});

test("the warning limits are cleared when the bar look is left", () => {
  assert.deepEqual(edit("info", { ...NODE, bar: [0, 100], low: 20, high: 90 }, { look: "big" }), {
    ...NODE,
    look: "big",
    minimum: 0,
    maximum: 100,
  });
});
