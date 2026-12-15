import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { captureLastStep, countLit, findFirstDifference } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, GUN_ICON } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const GRID_TOP = 30;
const GRID_BOTTOM = 46;
const TO_THIRD_ICON: readonly Step[] = ["PS5_RIGHT", "PS5_RIGHT"];
const TO_FOURTH_ICON: readonly Step[] = [...TO_THIRD_ICON, "PS5_RIGHT"];

type Align = "left" | "center" | "right";

function buildGridFile(align: Align): MenuFile {
  const items = [1, 2, 3, 4].map((position) => ({
    action: `Item ${position}`,
    id: `item${position}`,
    icon: GUN_ICON,
  }));
  const file = buildMenuFile("Rows", items, { listEnds: "stop" });
  const menu = { ...file.menu, grid: true, columns: 3, align };
  return { ...file, menu };
}

test("a short last row sits where the grid is aligned", () => {
  const findFirstLitColumn = (align: Align) => {
    const [frame] = captureLastStep(buildGridFile(align), TO_FOURTH_ICON);
    const columns = Array.from({ length: SCREEN_WIDTH }, (_, x) => x).filter(
      (x) => countLit(frame, { left: x, top: GRID_TOP, right: x + 1, bottom: GRID_BOTTOM }) > 0,
    );
    return Math.min(...columns);
  };
  const left = findFirstLitColumn("left");
  const center = findFirstLitColumn("center");
  const right = findFirstLitColumn("right");
  assert.ok(left < center && center < right);
});

test("Down from the third icon goes to the fourth, and Right does the same", () => {
  for (const align of ["left", "center", "right"] as const) {
    const down = captureLastStep(buildGridFile(align), [...TO_THIRD_ICON, "PS5_DOWN"]);
    const right = captureLastStep(buildGridFile(align), TO_FOURTH_ICON);
    assert.equal(findFirstDifference(down, right), null, align);
  }
});

test("Up from the short row goes to the nearest icon above", () => {
  const up = captureLastStep(buildGridFile("left"), [...TO_FOURTH_ICON, "PS5_UP"]);
  const first = captureLastStep(buildGridFile("left"), []);
  assert.equal(findFirstDifference(up, first), null);
  const centered = captureLastStep(buildGridFile("center"), [...TO_FOURTH_ICON, "PS5_UP"]);
  const second = captureLastStep(buildGridFile("center"), ["PS5_RIGHT"]);
  assert.equal(findFirstDifference(centered, second), null);
});

test("Left from the first icon of the second row goes to the last icon above", () => {
  const back = captureLastStep(buildGridFile("left"), [...TO_FOURTH_ICON, "PS5_LEFT"]);
  const third = captureLastStep(buildGridFile("left"), TO_THIRD_ICON);
  assert.equal(findFirstDifference(back, third), null);
});
