import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { captureLastStep, checkFrames, countLit, CROSS, DOWN } from "../frames.ts";

const POSITIONS = ["right", "bottom", "bottomLeft", "bottomRight"] as const;

const BODY = Array.from({ length: 12 }, (_, line) => `Line ${line + 1} of a long page`).join(" ");

const TABLE = {
  table: "Stats",
  columns: [{ title: "Gun" }, { title: "Kills", align: "right" }],
  rows: Array.from({ length: 9 }, (_, row) => [`Gun ${row + 1}`, String(row * 7)]),
};

type MoreOptions = Readonly<Record<string, string | boolean | number>>;

const buildMoreFile = (items: DrawingItem[], more?: MoreOptions): MenuFile => ({
  name: "More",
  status: false,
  save: false,
  ...(more ? { drawing: { more } } : {}),
  menu: { title: "MAIN", items },
});

const buildItemFile = (item: DrawingItem, more?: MoreOptions) => buildMoreFile([item], more);

const buildDownSteps = (count: number) => Array.from({ length: count }, () => DOWN);

const captureScreenFrame = (file: MenuFile, downs: number) =>
  captureLastStep(file, [CROSS, ...buildDownSteps(downs)])[0];

test("more arrows: the right edge shows down at the start, both in the middle, up at the end", () => {
  const file = buildItemFile({ text: "Read", body: BODY }, { shown: true });
  const countUpperArrow = (frame: Uint8Array) =>
    countLit(frame, { left: 121, top: 12, right: 128, bottom: 20 });
  const countLowerArrow = (frame: Uint8Array) =>
    countLit(frame, { left: 121, top: 56, right: 128, bottom: 64 });
  const start = captureScreenFrame(file, 0);
  const middle = captureScreenFrame(file, 1);
  const end = captureScreenFrame(file, 20);
  assert.equal(countUpperArrow(start), 0);
  assert.ok(countLowerArrow(start) > 0);
  assert.ok(countUpperArrow(middle) > 0 && countLowerArrow(middle) > 0);
  assert.ok(countUpperArrow(end) > 0);
  assert.equal(countLowerArrow(end), 0);
});

test("more arrows: a short page shows no arrow", () => {
  const shortPage = buildItemFile(
    { text: "Read", body: "Short" },
    { shown: true, position: "bottom" },
  );
  const frame = captureScreenFrame(shortPage, 0);
  assert.equal(countLit(frame, { left: 0, top: 56, right: 128, bottom: 64 }), 0);
});

for (const position of POSITIONS) {
  test(`more arrows: the stripped script draws the same frames on a text page, ${position}`, () => {
    checkFrames(buildItemFile({ text: "Read", body: BODY }, { shown: true, position }), [
      "PS5_CROSS",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_UP",
      "PS5_CIRCLE",
    ]);
  });
  test(`more arrows: the stripped script draws the same frames on a table, ${position}`, () => {
    checkFrames(buildItemFile(TABLE, { shown: true, position, spacing: 2 }), [
      "PS5_CROSS",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_CIRCLE",
    ]);
  });
}

const buildListFile = (count: number, more?: MoreOptions): MenuFile =>
  buildMoreFile(
    Array.from({ length: count }, (_, row) => ({
      switch: `Item ${row + 1}`,
      id: `item_${row + 1}`,
    })),
    more,
  );

const captureListFrame = (file: MenuFile, downs: number) =>
  captureLastStep(file, buildDownSteps(downs))[0];

const SCROLLING_LIST_LENGTH = 9;

test("more arrows: a list shows them in place of the scroll bar", () => {
  const file = buildListFile(SCROLLING_LIST_LENGTH, { shown: true });
  const countUpperArrow = (frame: Uint8Array) =>
    countLit(frame, { left: 121, top: 12, right: 128, bottom: 18 });
  const countLowerArrow = (frame: Uint8Array) =>
    countLit(frame, { left: 121, top: 58, right: 128, bottom: 64 });
  const start = captureListFrame(file, 0);
  const end = captureListFrame(file, SCROLLING_LIST_LENGTH - 1);
  assert.equal(countUpperArrow(start), 0);
  assert.ok(countLowerArrow(start) > 0);
  assert.ok(countUpperArrow(end) > 0);
  assert.equal(countLowerArrow(end), 0);
});

test("more arrows: a list that fits shows no arrow", () => {
  const frame = captureListFrame(buildListFile(3, { shown: true, position: "bottom" }), 0);
  assert.equal(countLit(frame, { left: 0, top: 58, right: 128, bottom: 64 }), 0);
});

for (const position of POSITIONS)
  test(`more arrows: the stripped script draws the same frames on a list, ${position}`, () => {
    checkFrames(buildListFile(SCROLLING_LIST_LENGTH, { shown: true, position }), [
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_UP",
    ]);
  });
