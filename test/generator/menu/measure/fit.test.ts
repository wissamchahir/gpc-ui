import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item } from "../../../../src/generator/menu/schema/items.ts";
import { readResolvedMenu } from "../../../../src/generator/resolve/read.ts";
import type { DrawingItem, MenuFile } from "../../../../src/generator/generate/menu-file.ts";
import { collectProblems } from "../../../collect-problems.ts";
import { collectOverflows } from "../../../collect-overflows.ts";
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
      'menu item 1, item 1, switch: "Fire mode and more" is 18 characters, and only 17 fit in a quick message. Shorten it.',
    ],
  );
});

test("fit: a label too long for its row says how to fix it", () => {
  const row = {
    name: "Fit",
    menu: { items: [{ choice: "Fire mode", id: "fire", options: ["Fire Only", "Hold"] }] },
  };
  assert.deepEqual(collectProblems(row), [
    'menu item 1, choice: "Fire mode" is 9 characters, and only 7 fit with its value. Shorten the label or its longest value.',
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
    problems.filter((problem) => /screens, and only \d+ fit/.test(problem)),
    ["menu: The menu has 257 screens, and only 255 fit. Take some out."],
    problems.slice(0, 3).join("\n"),
  );
});

test("fit: a label too long for its row reports its length and limit", () => {
  const label = "Fire mode";
  const overflows = collectOverflows({
    name: "Fit",
    menu: { items: [{ choice: label, id: "fire", options: ["Fire Only", "Hold"] }] },
  });
  assert.deepEqual(overflows, [{ key: "choice", length: label.length, limit: 7 }]);
});

test("fit: a label too long for a quick message reports its length and limit", () => {
  const overflows = collectOverflows(
    buildPagedFile({ switch: LONG_LABEL, id: "fire" }, SHOW_FIRST_SETTING),
  );
  assert.deepEqual(overflows, [{ key: "switch", length: LONG_LABEL.length, limit: 17 }]);
});

test("fit: a fold too long for its line reports its length and limit", () => {
  const label = "Everything about rapid fire";
  const [overflow] = collectOverflows({
    name: "Fit",
    menu: { items: [{ header: label, fold: true, items: [{ switch: "Burst", id: "burst" }] }] },
  });
  assert.equal(overflow?.length, label.length);
});
