import { test } from "node:test";
import assert from "node:assert/strict";
import { collectProblems } from "../../collect-problems.ts";

const LONG_LABEL_PROBLEM =
  'menu item 1, choice: "Fire mode" is 9 characters, and only 7 fit with its value. Shorten the label or its longest value.';

const buildFile = (
  extra: Readonly<Record<string, unknown>> = {},
  items: readonly unknown[] = [],
) => ({
  name: "Recover",
  ...extra,
  menu: {
    items: [{ choice: "Fire mode", id: "fire", options: ["Fire Only", "Hold"] }, ...items],
  },
});

test("recover: an unknown key and a too long label are reported together", () => {
  const problems = collectProblems(buildFile({ nmae: "x" }));
  assert.equal(problems.length, 2);
  assert.ok(problems.some((problem) => problem.includes("nmae")));
  assert.ok(problems.includes(LONG_LABEL_PROBLEM));
});

test("recover: a problem after a removed list entry keeps its original position", () => {
  const file = buildFile();
  const problems = collectProblems({ ...file, menu: { items: [5, ...file.menu.items] } });
  assert.equal(problems.length, 2);
  assert.ok(problems.includes(LONG_LABEL_PROBLEM.replace("menu item 1", "menu item 2")));
});

test("recover: a problem whose fix removes a required key reports only the schema problems", () => {
  const problems = collectProblems({
    name: "Recover",
    menu: { items: [{ choice: "Fire mode", id: "fire", options: "Hold" }] },
  });
  assert.ok(problems.length > 0);
  assert.ok(problems.every((problem) => !problem.includes("only 7 fit")));
});
