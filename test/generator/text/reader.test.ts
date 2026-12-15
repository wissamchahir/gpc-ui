import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { captureLastStep, checkFrames, countLit, CROSS, DOWN, GLYPH_WIDTH } from "../frames.ts";
import type { Step } from "../frames.ts";
import { RESTYLED_TEXT, TEXT_PAGE } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const HEADING = "# Moving\nUp and Down move.";
const MARKS = "| * Selected row\n| Option => OFF\n| Volume => 60%";
const TEXT_STEPS: readonly Step[] = [
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_CROSS",
  "PS5_DOWN",
  "PS5_DOWN",
  "PS5_UP",
  "PS5_CIRCLE",
];

test("the stripped script draws the same frames for a text page", () => {
  checkFrames(TEXT_PAGE, TEXT_STEPS);
});

test("the stripped script draws the same frames for a restyled text page", () => {
  checkFrames(RESTYLED_TEXT, TEXT_STEPS);
});

const buildPage = (body: string): MenuFile => ({
  name: "Text",
  status: false,
  save: false,
  menu: { title: "HELP", items: [{ text: "Notes", body }] },
});

const captureFrameAfter = (file: MenuFile, downs: number) =>
  captureLastStep(file, [CROSS, ...Array.from({ length: downs }, () => DOWN)])[0];

test("text marks: a box draws its sides, top and bottom", () => {
  const frame = captureFrameAfter(buildPage(MARKS), 0);
  assert.equal(countLit(frame, { left: 8, top: 12, right: 9, bottom: 49 }), 37);
  assert.equal(countLit(frame, { left: 118, top: 12, right: 119, bottom: 49 }), 37);
  assert.equal(countLit(frame, { left: 8, top: 48, right: 119, bottom: 49 }), 111);
});

test("text marks: a lit line fills its row and prints dark text", () => {
  const frame = captureFrameAfter(buildPage("* Lit line\nPlain"), 0);
  assert.equal(countLit(frame, { left: 1, top: 13, right: 127, bottom: 14 }), 126);
  assert.ok(countLit(frame, { left: 1, top: 13, right: 127, bottom: 24 }) < 126 * 11);
  assert.equal(countLit(frame, { left: 1, top: 35, right: 127, bottom: 36 }), 0);
});

test("text marks: a value is framed at the right edge", () => {
  const frame = captureFrameAfter(buildPage("Volume => 60%"), 0);
  const left = 2 + 14 * GLYPH_WIDTH - 2;
  assert.equal(countLit(frame, { left, top: 12, right: left + 1, bottom: 25 }), 13);
  assert.equal(countLit(frame, { left, top: 12, right: left + 25, bottom: 13 }), 25);
  assert.equal(countLit(frame, { left: 0, top: 12, right: left, bottom: 13 }), 0);
});

test("text marks: a heading sits between two rules", () => {
  const frame = captureFrameAfter(buildPage(HEADING), 0);
  assert.equal(countLit(frame, { left: 2, top: 16, right: 41, bottom: 17 }), 39);
  assert.equal(countLit(frame, { left: 86, top: 16, right: 126, bottom: 17 }), 40);
  assert.equal(countLit(frame, { left: 2, top: 13, right: 41, bottom: 16 }), 0);
});

test("text marks: the stripped script draws the same frames", () => {
  checkFrames(buildPage(`${HEADING}\n\n# Example\n${MARKS}\n* Lit and long enough to wrap`), [
    "PS5_CROSS",
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_DOWN",
    "PS5_UP",
  ]);
});

const countFirstLineLit = (frame: Uint8Array) =>
  countLit(frame, { left: 0, top: 14, right: SCREEN_WIDTH, bottom: 24 });

const countLastLineLit = (frame: Uint8Array) =>
  countLit(frame, { left: 0, top: 54, right: SCREEN_WIDTH, bottom: SCREEN_HEIGHT });

test("text page: a plain page shows five lines and scrolls to its last line", () => {
  const file = buildPage(
    "Version 1.0\n\nMade with GPC UI.\n\nHold L2 and press Options to open the menu.",
  );
  assert.ok(countLastLineLit(captureFrameAfter(file, 0)) > 0);
  const end = captureFrameAfter(file, 10);
  assert.ok(countLastLineLit(end) > 0);
  assert.equal(countFirstLineLit(end), countFirstLineLit(captureFrameAfter(file, 2)));
});
