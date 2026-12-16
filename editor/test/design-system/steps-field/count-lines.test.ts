import assert from "node:assert/strict";
import { test } from "node:test";
import { countLines } from "../../../src/design-system/steps-field/count-lines.ts";

test("an empty body is one line", () => {
  assert.equal(countLines(""), 1);
});

test("a short body is one line", () => {
  assert.equal(countLines("Hold both sticks"), 1);
});

test("a body wraps at the last whole word that fits", () => {
  assert.equal(countLines("Plug the Zen into your console."), 2);
});

test("a line break starts a new line", () => {
  assert.equal(countLines("One\nTwo\nThree"), 3);
});

test("an empty paragraph counts as a line", () => {
  assert.equal(countLines("One\n\nTwo"), 3);
});

test("a word longer than a line stays on its own line", () => {
  assert.equal(countLines("abcdefghijklmnopqrstuvwxyz"), 1);
  assert.equal(countLines("a abcdefghijklmnopqrstuvwxyz"), 2);
});

test("a body of exactly one line of characters does not wrap", () => {
  assert.equal(countLines("abcdefghi abcdefgh"), 1);
  assert.equal(countLines("abcdefghi abcdefghi"), 2);
});
