import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import type { Zen } from "../../../src/simulator/index.ts";
import { boot } from "../../simulator/boot.ts";
import { tapButtons } from "../zen-input.ts";
import { checkFrames, countLit, CROSS, DOWN, readPixel, startZen } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const FULL_ROW_LEFT = 2;
const FULL_ROW_RIGHT = 126;
const BACK_AREA = { left: 0, top: 0, right: 11, bottom: 12 };

const buildMenu = (
  items: DrawingItem[],
  drawing: MenuFile["drawing"] = {},
  extra: Record<string, unknown> = {},
): MenuFile => buildMenuFile("Probe", items, { drawing, ...extra });

const ROWS = [
  { header: "Aim" },
  { switch: "Turbo", id: "turbo" },
  { number: "Rate", id: "rate", minimum: 0, maximum: 9 },
];
const SUBMENU = [{ menu: "Aim", items: [{ switch: "Turbo", id: "turbo" }] }];

const startZenAfter = (file: MenuFile, buttons: readonly string[]) => {
  const zen = startZen(file);
  tapButtons(zen, ...buttons);
  return zen;
};
const findFullRows = (zen: Zen, top: number, bottom: number) =>
  Array.from({ length: bottom - top + 1 }, (_, offset) => top + offset).filter(
    (y) =>
      countLit(zen.oled, { left: FULL_ROW_LEFT, top: y, right: FULL_ROW_RIGHT, bottom: y + 1 }) ===
      FULL_ROW_RIGHT - FULL_ROW_LEFT,
  );

test("a line can sit below the title, above or below the hints, and under header rows", () => {
  const helpRows = [{ switch: "Turbo", id: "turbo", help: "Fires fast" }, ...ROWS.slice(2)];
  assert.equal(findFullRows(startZen(buildMenu(ROWS)), 8, 16).length, 0);
  assert.equal(findFullRows(startZen(buildMenu(ROWS, { title: { line: true } })), 8, 16).length, 1);
  const startHinted = (line: string) =>
    startZen(buildMenu(helpRows, { hint: { shown: true, line } }));
  assert.equal(findFullRows(startHinted("none"), 44, 63).length, 0);
  assert.equal(findFullRows(startHinted("above"), 44, 63).length, 1);
  assert.deepEqual(findFullRows(startHinted("below"), 44, 63), [63]);
  const countRuledRows = (list: { headerLine: boolean }) =>
    findFullRows(startZenAfter(buildMenu(ROWS, { list }), [DOWN]), 12, 30).length;
  assert.equal(countRuledRows({ headerLine: true }), 1);
  assert.equal(countRuledRows({ headerLine: false }), 0);
  for (const drawing of [
    { title: { line: true } },
    { hint: { shown: true, line: "above" } },
    { hint: { shown: true, line: "below" }, title: { line: true, position: "bottom" } },
    { list: { headerLine: false } },
  ] satisfies MenuFile["drawing"][])
    checkFrames(buildMenu(helpRows, drawing), ["PS5_DOWN", "PS5_UP"]);
});

test("the screen border goes round the status screen as well as the menu", () => {
  const file = buildMenu(ROWS, { screen: { border: 1 } }, { status: {} });
  const zen = boot(generatePreview(file));
  zen.run(20);
  const corners: readonly (readonly [number, number])[] = [
    [0, 0],
    [127, 0],
    [0, 63],
    [127, 63],
  ];
  for (const [x, y] of corners) assert.equal(readPixel(zen.oled, x, y), 1, `${x},${y}`);
  checkFrames(file, ["PS5_DOWN", "PS5_CIRCLE"]);
});

test("a centered menu puts each label before the middle and its value after it", () => {
  const zen = startZenAfter(buildMenu(ROWS, { screen: { align: "center" } }), [DOWN]);
  assert.equal(countLit(zen.oled, { left: 0, top: 24, right: 21, bottom: 35 }), 0);
  assert.ok(countLit(zen.oled, { left: 21, top: 24, right: 63, bottom: 35 }) > 10);
  assert.ok(countLit(zen.oled, { left: 65, top: 24, right: 101, bottom: 35 }) > 10);
  for (const align of ["left", "center", "right", "split"])
    checkFrames(buildMenu(ROWS, { legend: { shown: true, align } }), ["PS5_DOWN"]);
});

test("a back button shows on screens under the root, in the title bar or a corner", () => {
  const buildBackMenu = (back: Record<string, string>) => buildMenu(SUBMENU, { back });
  assert.equal(countLit(startZen(buildBackMenu({ style: "arrow" })).oled, BACK_AREA), 0);
  assert.ok(
    countLit(startZenAfter(buildBackMenu({ style: "arrow" }), [CROSS]).oled, BACK_AREA) > 3,
  );
  assert.equal(
    countLit(startZenAfter(buildBackMenu({ style: "none" }), [CROSS]).oled, BACK_AREA),
    0,
  );
  const corner = startZenAfter(buildBackMenu({ style: "text", position: "bottomRight" }), [CROSS]);
  assert.ok(countLit(corner.oled, { left: 96, top: 52, right: 128, bottom: 64 }) > 10);
  for (const style of ["arrow", "text", "arrowAndText"])
    for (const position of ["titleBar", "topLeft", "bottomLeft", "bottomRight"])
      checkFrames(buildBackMenu({ style, position }), ["PS5_CROSS", "PS5_CIRCLE"]);
});

test("the old button bar is refused with the options that replace it", () => {
  const plain = buildMenu(ROWS);
  const menu = { ...plain.menu, buttons: { square: "Reset" } };
  const file: MenuFile = { ...plain, menu };
  assert.throws(() => generatePreview(file), /"drawing\.legend".*"drawing\.back"/);
});
