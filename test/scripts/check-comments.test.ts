import assert from "node:assert/strict";
import { test } from "node:test";
import { findDisableDirectiveLines } from "../../scripts/check-comments/disable-directives.ts";
import { findGpcCommentLines } from "../../scripts/check-comments/gpc.ts";

test("GPC reports comments and leaves string contents alone", () => {
  const source = ['const string EXAMPLE[] = {"// /*"};', "// line", "/* block */"].join("\n");
  assert.deepEqual(findGpcCommentLines(source), [2, 3]);
});

test("script disable directives count as comments even when they suppress the rule", () => {
  const source = [
    'export const text = "// oxlint-disable";',
    "export const pattern = /[/*]eslint-disable/;",
    "export const template = `/* oxlint-disable ${text} */`;",
    "export {}; // oxlint-disable-line comments/no-comments",
  ].join("\n");
  assert.deepEqual(findDisableDirectiveLines(source, "example.ts"), [4]);
});
