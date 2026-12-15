import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import {
  captureLastStep,
  checkFrames,
  countLit,
  findFirstDifference,
  playSteps,
} from "../frames.ts";
import type { Step } from "../frames.ts";
import { buildMenuFile, MENU_TITLE } from "../layouts.ts";

const PAGED_ITEMS = [
  { switch: "Bumper swap", id: "swap", help: "Swap L1 and L2" },
  { choice: "Fire mode", id: "fire", options: ["Fire", "Always"] },
  { number: "Recoil", id: "recoil", minimum: 1, maximum: 100, default: 30, help: "Set power %" },
];

function buildPagedFile(
  drawing: MenuFile["drawing"] = {},
  extra: Record<string, unknown> = {},
): MenuFile {
  return buildMenuFile(
    "Paged",
    [{ menu: "Mods", paged: true, pageLabel: "MOD", items: PAGED_ITEMS, ...extra }],
    { drawing },
  );
}

const REPEATING = buildPagedFile({ controls: { repeat: true } });

const STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_RIGHT",
  "PS5_DOWN",
  "PS5_RIGHT",
  "PS5_DOWN",
  { press: "PS5_RIGHT" },
  800,
  { release: "PS5_RIGHT" },
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_UP",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for every paged look", () => {
  for (const header of ["twoCells", "oneCell", "none"])
    for (const slider of ["ticks", "line", "bar", "none"])
      checkFrames(
        buildPagedFile({ paged: { header, slider, hint: slider !== "bar", headerFrame: "line" } }),
        STEPS,
      );
  checkFrames(buildPagedFile({ paged: { border: 0, hintLine: false, fontSize: "medium" } }), STEPS);
});

test("Down after the last setting wraps to the first, and Up wraps back", () => {
  const first = captureLastStep(buildPagedFile(), ["PS5_CROSS"]);
  const wrapped = captureLastStep(buildPagedFile(), [
    "PS5_CROSS",
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_DOWN",
  ]);
  assert.equal(findFirstDifference(first, wrapped), null);
  const third = captureLastStep(buildPagedFile(), ["PS5_CROSS", "PS5_DOWN", "PS5_DOWN"]);
  const up = captureLastStep(buildPagedFile(), ["PS5_CROSS", "PS5_UP"]);
  assert.equal(findFirstDifference(third, up), null);
});

test("Left and Right change the setting on the page, and holding repeats", () => {
  const before = captureLastStep(REPEATING, ["PS5_CROSS", "PS5_UP"]);
  const once = captureLastStep(REPEATING, ["PS5_CROSS", "PS5_UP", "PS5_RIGHT"]);
  const held = captureLastStep(REPEATING, [
    "PS5_CROSS",
    "PS5_UP",
    { press: "PS5_RIGHT" },
    1000,
    { release: "PS5_RIGHT" },
  ]);
  assert.notEqual(findFirstDifference(before, once), null);
  assert.notEqual(findFirstDifference(once, held), null);
  const flipped = captureLastStep(REPEATING, ["PS5_CROSS", "PS5_RIGHT"]);
  const crossed = captureLastStep(REPEATING, ["PS5_CROSS", "PS5_CROSS"]);
  assert.equal(findFirstDifference(flipped, crossed), null);
});

test("a paged menu holds only switches, numbers and choices", () => {
  assert.throws(
    () =>
      readResolvedMenu(
        buildPagedFile({}, { items: [...PAGED_ITEMS, { action: "Reset", do: "reset" }] }),
      ),
    /only switches, numbers and choices/,
  );
  assert.throws(
    () => readResolvedMenu(buildPagedFile({}, { pageLabel: "TOOLONG" })),
    /at most 6 fit/,
  );
});

test("a paged menu of switches or choices only builds, in a submenu and as the root", () => {
  const switches = [
    { switch: "A", id: "a" },
    { switch: "B", id: "b" },
  ];
  const choices = [{ choice: "C", id: "c", options: ["x", "y"] }];
  const switchesMenu = { title: MENU_TITLE, paged: true, items: switches };
  const choicesMenu = { title: MENU_TITLE, paged: true, items: choices };
  const files: MenuFile[] = [
    buildPagedFile({}, { items: switches }),
    { ...buildPagedFile(), menu: switchesMenu },
    { ...buildPagedFile(), menu: choicesMenu },
  ];
  for (const file of files)
    playSteps(boot(generatePreview(file)), ["PS5_CROSS", "PS5_RIGHT", "PS5_DOWN", "PS5_RIGHT"]);
});

test("the header and hint leave a blank row under their descenders", () => {
  const zen = boot(generatePreview(buildPagedFile()));
  playSteps(zen, ["PS5_CROSS", "PS5_DOWN", "PS5_DOWN"]);
  const isLit = (y: number) =>
    countLit(zen.oled, { left: 40, top: y, right: 126, bottom: y + 1 }) > 0;
  assert.equal(isLit(13), true);
  assert.equal(isLit(12), false);
  assert.equal(isLit(63), true);
  assert.equal(isLit(62), false);
});
