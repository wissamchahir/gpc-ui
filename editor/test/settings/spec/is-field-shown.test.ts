import assert from "node:assert/strict";
import { test } from "node:test";
import type { Field } from "../../../src/settings/spec/field.ts";
import { isFieldShown } from "../../../src/settings/spec/is-field-shown.ts";

const LOOK: Field = {
  key: "look",
  label: "Style",
  description: "Sets the style.",
  control: "select",
  options: [{ value: "words", label: "Text" }],
  fallback: "words",
};
const ON: Field = {
  key: "on",
  label: "On text",
  description: "Sets the text.",
  control: "text",
  placeholder: "Armed",
  showWhen: { key: "look", is: "words" },
};

test("a field without a condition is shown", () => {
  assert.equal(isFieldShown(LOOK, [LOOK, ON], {}), true);
});

test("a field is shown when the controlling value matches", () => {
  assert.equal(isFieldShown(ON, [LOOK, ON], { look: "words" }), true);
});

test("a field is shown when the controlling value is missing and the fallback matches", () => {
  assert.equal(isFieldShown(ON, [LOOK, ON], {}), true);
});

test("a field is hidden when the controlling value differs", () => {
  assert.equal(isFieldShown(ON, [LOOK, ON], { look: "dot" }), false);
});
