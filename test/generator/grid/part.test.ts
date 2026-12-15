import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { checkFrames, findFirstDifference, playSteps, readFrame } from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, GRID_PAGE, GUN_ICON, MENU_TITLE, RESTYLED_GRID } from "../layouts.ts";

const WALK: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_LEFT",
  "PS5_CROSS",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for an icon grid", () => {
  checkFrames(GRID_PAGE, WALK);
});

test("the stripped script draws the same frames for a restyled icon grid", () => {
  checkFrames(RESTYLED_GRID, WALK);
});

const buildListFile = (items: MenuFile["menu"]["items"]): MenuFile =>
  buildMenuFile("Small", items, { listEnds: "stop" });
const buildSmallGridFile = (items: MenuFile["menu"]["items"]): MenuFile => {
  const menu = { title: MENU_TITLE, grid: true, items };
  return { ...buildListFile(items), menu };
};
const SMALL_WALK: readonly Step[] = [
  "PS5_CROSS",
  "PS5_CIRCLE",
  "PS5_RIGHT",
  "PS5_CROSS",
  "PS5_LEFT",
  "PS5_RIGHT",
  "PS5_RIGHT",
  "PS5_CROSS",
];

const playSmallWalk = (script: string) => playSteps(boot(script), SMALL_WALK);
const playSmallGrid = (file: MenuFile) => playSmallWalk(generateUnoptimized(file));

function checkSmallGrid(file: MenuFile, expected: readonly Uint8Array[]): void {
  for (const shouldUnrollItems of [false, true]) {
    for (const shouldStoreDefaults of [false, true]) {
      assert.equal(
        findFirstDifference(
          expected,
          playSmallWalk(generateUnoptimized(file, shouldUnrollItems, shouldStoreDefaults)),
        ),
        null,
        `unrolled ${shouldUnrollItems}, stored ${shouldStoreDefaults}`,
      );
    }
  }
  assert.equal(findFirstDifference(expected, playSmallWalk(generatePreview(file))), null);
}

test("a grid of only actions builds and runs", () => {
  const actions = buildSmallGridFile([
    { action: "Reset", do: "reset", icon: GUN_ICON },
    { action: "Fire", id: "fire", icon: GUN_ICON },
    { action: "Close", do: "close", icon: GUN_ICON },
  ]);
  checkSmallGrid(actions, playSmallGrid(actions));
  const submenu = buildListFile([
    { switch: "Rapid", id: "rapid" },
    {
      menu: "Actions",
      grid: true,
      items: [
        { action: "Fire", id: "fire", icon: GUN_ICON },
        { action: "Close", do: "close", icon: GUN_ICON },
      ],
    },
  ]);
  checkSmallGrid(submenu, playSmallGrid(submenu));
});

test("a small grid opens its submenu and text items, and a text item has an icon", () => {
  const file = buildSmallGridFile([
    { text: "About", body: "Hello there", icon: GUN_ICON },
    { menu: "More", icon: GUN_ICON, items: [{ action: "Close", do: "close" }] },
  ]);
  const frames = playSmallGrid(file);
  checkSmallGrid(file, frames);
  assert.notEqual(
    findFirstDifference([frames[0]], [readFrame(frames, 1)]),
    null,
    "Cross opens the text screen",
  );
});
