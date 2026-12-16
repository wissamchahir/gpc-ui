import assert from "node:assert/strict";
import { test } from "node:test";
import { tokenize } from "../../src/script/highlight.ts";

test("tokenize sorts a line into code roles", () => {
  const kinds = tokenize('if (get_val(PS5_R2) > 50) set_val("x"); // fire').map(
    (token) => token.kind,
  );
  assert.deepEqual(kinds, [
    "keyword",
    "plain",
    "punctuation",
    "function",
    "punctuation",
    "constant",
    "punctuation",
    "plain",
    "punctuation",
    "plain",
    "number",
    "punctuation",
    "plain",
    "function",
    "punctuation",
    "string",
    "punctuation",
    "plain",
    "comment",
  ]);
});

test("tokenize keeps the line text intact", () => {
  const line = "int value = 3;";
  assert.equal(
    tokenize(line)
      .map((token) => token.text)
      .join(""),
    line,
  );
});
