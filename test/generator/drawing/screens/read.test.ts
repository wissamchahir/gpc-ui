import assert from "node:assert/strict";
import { test } from "node:test";
import { generateUnoptimized } from "../../../../src/generator/generate/unoptimized.ts";
import { MenuError } from "../../../../src/generator/menu/error.ts";
import { readResolvedMenu } from "../../../../src/generator/resolve/read.ts";
import type { MenuFile, DrawingItem } from "../../../../src/generator/generate/menu-file.ts";
import type { Look } from "../../../../src/generator/options/catalog.ts";
import { DASHBOARD_PAGE, GRID_PAGE, PICTURE_PAGE, TABLE_PAGE } from "../../layouts.ts";
import { requireValue } from "../../../require-value.ts";

const TOGGLE = { switch: "Fire", id: "fire" };
const buildFile = (...items: DrawingItem[]): MenuFile => ({
  name: "Test",
  menu: { title: "MAIN", items },
});
const BASIC = buildFile(TOGGLE);

function generateWithOptions(file: MenuFile, options: DrawingItem): string {
  const copy = structuredClone(file);
  const lastItem = copy.menu.items.at(-1);
  assert.ok(lastItem);
  Object.assign(lastItem, options);
  return generateUnoptimized(copy);
}

test("screen options stay local, including grid pictures and panel margins", () => {
  const cases: [MenuFile, DrawingItem, Look][] = [
    [
      GRID_PAGE,
      { columns: 2, align: "left", gap: 5 },
      { cells: { columns: 2, anchor: "left", spacing: 5 } },
    ],
    [
      DASHBOARD_PAGE,
      { frame: false, align: "right", font: "small", gap: 3, padding: 2 },
      {
        tiles: { border: 0, align: "right", fontSize: "small", spacing: 3 },
        labels: { fontSize: "small" },
        screen: { padding: 2 },
      },
    ],
    [
      TABLE_PAGE,
      { lines: "rows", padding: 3 },
      { rows: { border: 1, padding: 3 }, header: { border: 1 } },
    ],
    [PICTURE_PAGE, { full: true }, { title: { shown: false } }],
    [
      buildFile({ text: "Help", body: "Hello" }),
      { align: "center" },
      { text: { align: "center" } },
    ],
  ];
  for (const [file, short, screenDrawing] of cases)
    assert.equal(
      generateWithOptions(file, short),
      generateWithOptions(file, { screenDrawing }),
      JSON.stringify(short),
    );
});

test("a root grid translates its layout and preserves explicit drawing overrides", () => {
  const gridItems = requireValue(GRID_PAGE.menu.items[1]).items;
  assert.ok(gridItems);
  const grid = { grid: true, title: "MAIN", items: gridItems };
  const original = { ...BASIC, menu: grid, drawing: { cells: { columns: 3, anchor: "right" } } };
  const short = { ...original, menu: { ...grid, columns: 2, gap: 2, align: "left" } };
  assert.equal(generateUnoptimized(original), generateUnoptimized(short));
  assert.equal(
    generateUnoptimized({ ...short, drawing: undefined }),
    generateUnoptimized({
      ...BASIC,
      menu: grid,
      drawing: { cells: { columns: 2, anchor: "left", spacing: 2 } },
    }),
  );
});

test("short spacing outside the drawing range raises an error that names the range", () => {
  const grid = structuredClone(GRID_PAGE);
  requireValue(grid.menu.items[1])["gap"] = 9;
  assert.throws(
    () => readResolvedMenu(grid),
    (error: unknown) => {
      assert.ok(error instanceof MenuError);
      assert.deepEqual(error.problems, [
        { path: ["menu", "items", 1, "gap"], message: "Use a whole number from 0 to 8." },
      ]);
      return true;
    },
  );
});
