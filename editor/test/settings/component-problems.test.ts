import assert from "node:assert/strict";
import { test } from "node:test";
import { LINE_CHARACTERS } from "gpc-ui/generator/menu/limits.ts";
import type { TextOverflow } from "../../src/build/problem.ts";
import { countText, type ComponentProblem } from "../../src/settings/component-problems.ts";

const KEY = "title";
const BUILT_TEXT = "Rapid fire and anti-recoil";
const LOWER_LIMIT = 9;
const USUAL_OVERFLOW: TextOverflow = {
  text: BUILT_TEXT,
  length: BUILT_TEXT.length,
  limit: LINE_CHARACTERS,
};
const LOWER_OVERFLOW: TextOverflow = { ...USUAL_OVERFLOW, limit: LOWER_LIMIT };

const buildProblem = (message: string, overflow: TextOverflow | null): ComponentProblem => ({
  message,
  overflow,
  place: { kind: "component", path: [], name: "Menu", field: { key: KEY, label: "Title" } },
});

const count = (problems: readonly ComponentProblem[], text: string) =>
  countText(problems, { key: KEY, text, controller: "playstation" });

test("countText shows only the count at the usual limit", () => {
  assert.deepEqual(count([buildProblem("Too long.", USUAL_OVERFLOW)], BUILT_TEXT), {
    overflow: { length: BUILT_TEXT.length, limit: LINE_CHARACTERS },
    messages: [],
  });
});

test("countText keeps the message when the limit is lower than usual", () => {
  const { messages } = count([buildProblem("Beside its mark.", LOWER_OVERFLOW)], BUILT_TEXT);
  assert.deepEqual(messages, ["Beside its mark."]);
});

test("countText counts against the lowest limit", () => {
  const problems = [
    buildProblem("Too long.", USUAL_OVERFLOW),
    buildProblem("Beside its mark.", LOWER_OVERFLOW),
  ];
  assert.equal(count(problems, BUILT_TEXT).overflow?.limit, LOWER_LIMIT);
});

test("countText counts the text typed since the build", () => {
  const typed = BUILT_TEXT.slice(0, -1);
  const { overflow } = count([buildProblem("Too long.", USUAL_OVERFLOW)], typed);
  assert.equal(overflow?.length, typed.length);
});

test("countText drops the count and the message once the typed text fits", () => {
  const report = count([buildProblem("Beside its mark.", LOWER_OVERFLOW)], "Rapid");
  assert.deepEqual(report, { overflow: null, messages: [] });
});

test("countText counts a button name as the characters the Zen shows", () => {
  const typed = `{cross} ${"a".repeat(LINE_CHARACTERS)}`;
  const { overflow } = count([buildProblem("Too long.", USUAL_OVERFLOW)], typed);
  assert.equal(overflow?.length, LINE_CHARACTERS + 2);
});

test("countText keeps the measured length of a title taken from another field", () => {
  const { overflow } = count([buildProblem("Too long.", { ...USUAL_OVERFLOW, text: "" })], "");
  assert.equal(overflow?.length, BUILT_TEXT.length);
});

test("countText keeps problems that are not about length", () => {
  const { messages } = count([buildProblem("Add some text.", null)], "");
  assert.deepEqual(messages, ["Add some text."]);
});
