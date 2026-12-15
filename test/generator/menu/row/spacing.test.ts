import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import type { MenuFile, DrawingItem } from "../../../../src/generator/generate/menu-file.ts";
import type { Zen } from "../../../../src/simulator/index.ts";
import { tapButtons } from "../../zen-input.ts";
import { requireValue } from "../../../require-value.ts";
import { countLit, CROSS, DOWN, startZen } from "../../frames.ts";
import type { Area } from "../../frames.ts";
import { buildMenuFile } from "../../layouts.ts";

const SCREEN_WIDTH = 128;
const MINIMUM_GAP = 3;

const buildMenu = (items: DrawingItem[], drawing: MenuFile["drawing"] = {}): MenuFile =>
  buildMenuFile("Probe", items, { drawing });

const countGaps = (zen: Zen, top: number, bottom: number) => {
  const columns = Array.from(
    { length: SCREEN_WIDTH },
    (_, x) => countLit(zen.oled, { left: x, top, right: x + 1, bottom: bottom + 1 }) > 0,
  );
  const first = columns.indexOf(true);
  const last = columns.lastIndexOf(true);
  let gapCount = 0;
  let blankRun = 0;
  for (let x = first; x <= last; x++) {
    if (columns[x]) {
      if (blankRun >= MINIMUM_GAP) gapCount++;
      blankRun = 0;
    } else blankRun++;
  }
  return gapCount;
};

const ALIGNED = [
  { number: "Rate", id: "rate", minimum: 0, maximum: 20 },
  { choice: "Fire mode", id: "fire", options: ["Hold", "Tap"] },
  { switch: "Turbo", id: "turbo" },
];

test("an aligned label keeps a gap before its value", () => {
  const drawings: MenuFile["drawing"][] = [
    { label: { align: "right" } },
    { label: { align: "center" } },
    { value: { align: "center" } },
    { label: { align: "center" }, value: { align: "center" } },
  ];
  for (const drawing of drawings) {
    const zen = startZen(buildMenu(ALIGNED, drawing));
    assert.equal(countGaps(zen, 37, 46), 1, JSON.stringify(drawing));
  }
});

test("the count leaves every row its full width", () => {
  const items = Array.from({ length: 120 }, (_, index) => ({
    switch: `Row ${index}`,
    id: `row${index}`,
  }));
  const source = generatePreview(buildMenu(items, { scrollbar: { style: "count" } }));
  assert.match(source, /"Row 119"/);
});

test("a whole-screen hold fill stays behind the title and rows", () => {
  const zen = startZen(
    buildMenu([
      { switch: "Rapid fire", id: "rapid" },
      {
        action: "Reset to defaults",
        do: "reset",
        hold: true,
        drawing: { progress: { style: "screen" } },
      },
      { switch: "Auto run", id: "run" },
    ]),
  );
  tapButtons(zen, DOWN);
  zen.press(CROSS);
  zen.run(480);
  const hasDark = (area: Area) =>
    countLit(zen.oled, area) < (area.right - area.left) * (area.bottom - area.top);
  assert.ok(
    countLit(zen.oled, { left: 2, top: 40, right: 3, bottom: 41 }),
    "the fill shows below the rows",
  );
  assert.ok(hasDark({ left: 51, top: 1, right: 61, bottom: 11 }), "the title text stays readable");
  assert.ok(hasDark({ left: 4, top: 13, right: 41, bottom: 23 }), "the row above stays readable");
});

test("holding Cross on a choice repeats it", () => {
  const zen = startZen(
    buildMenu(
      [
        { choice: "Mode", id: "mode", options: ["A", "B", "C", "D", "E"] },
        { switch: "Turbo", id: "turbo" },
      ],
      { controls: { repeat: true } },
    ),
  );
  zen.press(CROSS);
  const seen = new Set<number>();
  for (let wait = 0; wait < 10; wait++) {
    zen.run(100);
    const settings = zen.readVariable("setting");
    assert.ok(Array.isArray(settings), "The setting variable is not an array");
    seen.add(requireValue(settings[0]));
  }
  assert.ok(seen.size >= 3, [...seen].join(" "));
});
