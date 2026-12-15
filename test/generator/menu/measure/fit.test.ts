import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item } from "../../../../src/generator/menu/schema/items.ts";
import { readResolvedMenu } from "../../../../src/generator/resolve/read.ts";
import type { DrawingItem, MenuFile } from "../../../../src/generator/generate/menu-file.ts";
import { collectProblems } from "../../../collect-problems.ts";
import { requireValue } from "../../../require-value.ts";

const SHOW_FIRST_SETTING = { code: "main { show_value(0); }" };
const LONG_LABEL = "Fire mode and more";

type PagedTestItem = DrawingItem & Extract<Item, { switch: string } | { choice: string }>;

const buildPagedFile = (item: PagedTestItem, extra: Record<string, unknown> = {}) =>
  ({
    name: "Fit",
    ...extra,
    menu: { title: "MENU", items: [{ menu: "Mods", paged: true, items: [item] }] },
  }) satisfies MenuFile;

const findQuickProblems = (file: MenuFile) =>
  collectProblems(file).filter((problem) => problem.includes("quick message"));

test("fit: a setting that no toast shows is not held to the quick message's line", () => {
  assert.deepEqual(findQuickProblems(buildPagedFile({ switch: LONG_LABEL, id: "fire" })), []);
  assert.deepEqual(
    findQuickProblems(
      buildPagedFile({ choice: "Fire mode", id: "fire", options: ["Fire Only", "Hold"] }),
    ),
    [],
  );
});

test("fit: a setting that show_value shows gets the quick message's whole line for its label", () => {
  assert.deepEqual(
    findQuickProblems(
      buildPagedFile({ switch: "Fire mode and mor", id: "fire" }, SHOW_FIRST_SETTING),
    ),
    [],
  );
  assert.deepEqual(
    findQuickProblems(
      buildPagedFile(
        { choice: "Fire mode", id: "fire", options: ["Fire Only"] },
        SHOW_FIRST_SETTING,
      ),
    ),
    [],
  );
  assert.deepEqual(
    findQuickProblems(buildPagedFile({ switch: LONG_LABEL, id: "fire" }, SHOW_FIRST_SETTING)),
    [
      '"Fire mode and more": the label is 18 characters; a quick message shows it on one line, where at most 17 fit',
    ],
  );
});

test("fit: a label too long for its row says how to fix it", () => {
  const row = {
    name: "Fit",
    menu: { items: [{ choice: "Fire mode", id: "fire", options: ["Fire Only", "Hold"] }] },
  };
  assert.deepEqual(collectProblems(row), [
    '"Fire mode" on MENU: the label is 9 characters; with its value, at most 7 fit in the small font; shorten the label or its longest value',
  ]);
});

test("fit: show_value checks only the settings it can display", () => {
  const file = buildPagedFile({ switch: LONG_LABEL, id: "fire" });
  const page = requireValue(file.menu.items[0]);
  page.items.push({ switch: "Zoom", id: "zoom" });
  for (const code of [
    "main { show_value(ZOOM); }",
    "main { show_value(1); }",
    "// show_value(FIRE)",
  ])
    assert.deepEqual(findQuickProblems({ ...file, code }), []);
  for (const code of ["main { show_value(FIRE); }", "main { show_value(slot); }"])
    assert.equal(findQuickProblems({ ...file, code }).length, 1);
});

test("fit: a disabled message does not limit the labels show_value shows", () => {
  const file = buildPagedFile({ switch: LONG_LABEL, id: "fire" }, SHOW_FIRST_SETTING);
  const drawn = { ...file, drawing: { message: { shown: false } } };
  assert.doesNotThrow(() => readResolvedMenu(drawn));
  assert.throws(() => readResolvedMenu({ ...drawn, drawing: {} }), /quick message/);
});

test("fit: a menu over the screen limit reports the same limit once", () => {
  const items = Array.from({ length: 256 }, (_, index) => ({
    menu: `Page ${index}`,
    items: [{ action: "Go", do: "close" }],
  }));
  const problems = collectProblems({ name: "Fit", menu: { items } });
  assert.deepEqual(
    problems.filter((problem) => /at most \d+ screens/.test(problem)),
    ["menu: at most 255 screens"],
    problems.slice(0, 3).join("\n"),
  );
});
