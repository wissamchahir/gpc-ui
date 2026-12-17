import assert from "node:assert/strict";
import { test } from "node:test";
import { readMenu } from "gpc-ui/generator/menu/read.ts";
import { MenuError } from "gpc-ui/generator/menu/error.ts";
import { locateProblem } from "../../../src/build/problem.ts";
import type { MenuFile } from "../../../src/document/menu-file.ts";
import { filterComponentProblems } from "../../../src/settings/component-problems.ts";
import { listProblemSections } from "../../../src/settings/inspector/list-problem-sections.ts";
import { findSpec } from "../../../src/settings/spec/find-spec.ts";

const SUB_MENU_PATH = ["menu", "items", 0];

const buildFile = (label: string): MenuFile => ({
  name: "Sections",
  menu: { title: "MENU", items: [{ menu: label, items: [{ switch: "Burst", id: "burst" }] }] },
});

function listSections(file: MenuFile): readonly string[] {
  const sections = findSpec("menu")?.sections ?? [];
  try {
    readMenu(file);
    return listProblemSections(sections, []);
  } catch (error) {
    if (!(error instanceof MenuError)) throw error;
    const problems = error.problems.map((problem) => locateProblem(file, problem));
    return listProblemSections(sections, filterComponentProblems(problems, SUB_MENU_PATH));
  }
}

test("listProblemSections finds the title section when the label makes the title too long", () => {
  assert.deepEqual(listSections(buildFile("Rapid fire and anti-recoil")), ["Title"]);
});

test("listProblemSections finds no section without a problem", () => {
  assert.deepEqual(listSections(buildFile("Rapid")), []);
});
