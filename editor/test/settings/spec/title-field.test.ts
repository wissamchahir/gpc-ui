import assert from "node:assert/strict";
import { test } from "node:test";
import { createTitleField, showFallbackTitle } from "../../../src/settings/spec/title-field.ts";

const EXAMPLE = "SENSITIVITY";
const TITLE_FIELD = createTitleField("Name shown at the top of this screen.", EXAMPLE);

const readPlaceholder = (name: string) => {
  const field = showFallbackTitle(TITLE_FIELD, name);
  return field.control === "text" ? field.placeholder : null;
};

test("showFallbackTitle shows the title the Zen takes from the name", () => {
  assert.equal(readPlaceholder("Rapid fire"), "RAPID FIRE");
});

test("showFallbackTitle keeps the example without a name", () => {
  assert.equal(readPlaceholder(""), EXAMPLE);
});
