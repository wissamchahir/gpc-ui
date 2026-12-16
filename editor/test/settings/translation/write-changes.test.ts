import assert from "node:assert/strict";
import { test } from "node:test";
import { writeChanges } from "../../../src/settings/translation/write-changes.ts";

const TAKEN: ReadonlySet<string> = new Set();

test("writeChanges passes changes of a kind without translation through", () => {
  assert.deepEqual(writeChanges("number", {}, { minimum: 0, step: undefined }, TAKEN), {
    minimum: 0,
    step: undefined,
  });
});

test("writeChanges removes a switch that turns off", () => {
  assert.deepEqual(writeChanges("number", { wrap: true }, { wrap: false }, TAKEN), {
    wrap: undefined,
  });
});

test("writeChanges stores a switch that turns on", () => {
  assert.deepEqual(writeChanges("number", {}, { wrap: true }, TAKEN), { wrap: true });
});

test("writeChanges leaves a translation alone when its keys do not change", () => {
  assert.deepEqual(writeChanges("menu", { grid: true }, { numbered: true }, TAKEN), {
    numbered: true,
  });
});

test("writeChanges ignores values that are not JSON", () => {
  assert.deepEqual(writeChanges("number", {}, { unit: () => "%" }, TAKEN), { unit: undefined });
});
