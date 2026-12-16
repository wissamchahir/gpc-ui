import assert from "node:assert/strict";
import { test } from "node:test";
import { clearHiddenFields } from "../../../src/settings/translation/clear-hidden-fields.ts";
import { findSpec } from "../../../src/settings/spec/find-spec.ts";

const spec = (kindKey: string) => {
  const found = findSpec(kindKey);
  if (found === null) throw new Error(kindKey);
  return found;
};

test("clearHiddenFields clears the text of a switch that stops showing words", () => {
  const node = { switch: "S", id: "s", on: "Armed", off: "Safe" };
  assert.deepEqual(clearHiddenFields(spec("switch"), node, { look: "dot" }), {
    look: "dot",
    on: undefined,
    off: undefined,
  });
});

test("clearHiddenFields keeps fields that stay shown", () => {
  const node = { switch: "S", id: "s", on: "Armed" };
  assert.deepEqual(clearHiddenFields(spec("switch"), node, { look: "words" }), { look: "words" });
});

test("clearHiddenFields uses the fallback when the controlling field is missing", () => {
  const node = { switch: "S", id: "s", on: "Armed" };
  assert.deepEqual(clearHiddenFields(spec("switch"), node, { look: undefined }), {
    look: undefined,
  });
});

test("clearHiddenFields clears the bar options when the bar goes", () => {
  const node = { number: "N", bar: true, look: "ticks", limits: true };
  assert.deepEqual(clearHiddenFields(spec("number"), node, { bar: undefined }), {
    bar: undefined,
    look: undefined,
    limits: undefined,
  });
});

test("clearHiddenFields does nothing to a field that was already hidden", () => {
  const node = { number: "N", look: "ticks" };
  assert.deepEqual(clearHiddenFields(spec("number"), node, { default: 5 }), { default: 5 });
});

test("clearHiddenFields clears the sampling of an info that stops being a graph", () => {
  const node = { info: "I", value: "v", look: "graph", samples: 16, every: 100 };
  assert.deepEqual(clearHiddenFields(spec("info"), node, { look: "plain" }), {
    look: "plain",
    samples: undefined,
    every: undefined,
  });
});

test("clearHiddenFields clears the radio mark when the look changes", () => {
  const node = { choice: "C", look: "radio", mark: "check" };
  assert.deepEqual(clearHiddenFields(spec("choice"), node, { look: "plain" }), {
    look: "plain",
    mark: undefined,
  });
});

test("clearHiddenFields clears the placeholder of hidden rows", () => {
  const node = { hidden: "placeholder", placeholder: "dots" };
  assert.deepEqual(clearHiddenFields(spec("script"), node, { hidden: "strike" }), {
    hidden: "strike",
    placeholder: undefined,
  });
});

test("clearHiddenFields clears the options of the old layout", () => {
  const node = { menu: "M", items: [], grid: true, columns: 3, gap: 2, align: "left" };
  assert.deepEqual(clearHiddenFields(spec("menu"), node, { grid: undefined, paged: true }), {
    grid: undefined,
    paged: true,
    columns: undefined,
    gap: undefined,
    align: undefined,
  });
});
