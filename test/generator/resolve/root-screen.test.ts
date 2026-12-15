import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../src/generator/generate/preview.ts";
import { generateUnoptimized } from "../../../src/generator/generate/unoptimized.ts";
import type { MenuFile, DrawingItem } from "../../../src/generator/generate/menu-file.ts";
import { boot } from "../../simulator/boot.ts";
import { open } from "../zen-input.ts";
import { checkFrames, CIRCLE, countLit, CROSS, readMenuFlag, startZen } from "../frames.ts";
import { buildMenuFile } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;
const SCREEN = { left: 0, top: 0, right: SCREEN_WIDTH, bottom: SCREEN_HEIGHT };

const buildRootedFile = (items: DrawingItem[]): MenuFile =>
  buildMenuFile("Probe", items, { menu: { title: "", items } });

const TABLE: DrawingItem = {
  table: "Weapons",
  columns: ["Gun", "Dmg"],
  rows: [
    ["AR", 32],
    ["SMG", 24],
  ],
};
const COMPONENTS: Record<string, DrawingItem> = {
  table: TABLE,
  text: { text: "Read me", body: "One page of text." },
  gauge: { gauge: "Volume", id: "volume", minimum: 0, maximum: 100 },
  steps: {
    steps: "Setup",
    pages: [
      { title: "One", body: "First page." },
      { title: "Two", body: "Second page." },
    ],
  },
  selector: {
    menu: "Pick",
    selector: true,
    items: [
      { switch: "Rapid", id: "rapid" },
      { number: "Rate", id: "rate", minimum: 0, maximum: 9 },
    ],
  },
};

const readScreenNumber = (file: MenuFile) => {
  const zen = boot(generateUnoptimized(file));
  open(zen);
  return zen.readVariable("screen");
};

test("a single screen component at the root opens straight onto it", () => {
  for (const [name, component] of Object.entries(COMPONENTS)) {
    const file = buildRootedFile([component]);
    assert.notEqual(readScreenNumber(file), 0, name);
    checkFrames(file, ["PS5_DOWN", "PS5_UP", "PS5_CIRCLE"]);
  }
  const zen = startZen(buildRootedFile([TABLE]));
  assert.ok(zen.readScreenText().join(" ").includes("SMG"));
});

test("Circle at a root component closes the menu", () => {
  const zen = startZen(buildRootedFile([TABLE]));
  zen.tap(CIRCLE);
  zen.run(30);
  assert.equal(countLit(zen.oled, SCREEN), 0);
});

test("one row that is not a screen stays a list", () => {
  assert.equal(readScreenNumber(buildRootedFile([{ switch: "Rapid", id: "rapid" }])), 0);
  assert.equal(
    readScreenNumber(buildRootedFile([{ menu: "More", items: [{ switch: "A", id: "a" }] }])),
    0,
  );
});

test("an empty file draws an empty screen with no added row", () => {
  const file = buildRootedFile([]);
  assert.ok(!generateUnoptimized(file).includes('"Close"'));
  const zen = startZen(file);
  assert.equal(countLit(zen.oled, SCREEN), 0);
  zen.tap(CROSS);
  zen.run(30);
  assert.equal(readMenuFlag(zen), 1);
});

test("a root list with no title draws no title bar", () => {
  const zen = startZen(buildRootedFile([{ switch: "Rapid", id: "rapid" }]));
  for (let x = 0; x < SCREEN_WIDTH; x++) assert.equal(zen.oled[x], 1, `top row, x ${x}`);
  assert.throws(() =>
    generatePreview(buildRootedFile([{ menu: "", items: [{ switch: "A", id: "a" }] }])),
  );
});

test("a paged or selector submenu beside another row builds and draws the same stripped", () => {
  for (const look of ["paged", "selector"])
    checkFrames(
      buildRootedFile([
        { switch: "X", id: "x" },
        {
          menu: "Pick",
          [look]: true,
          items: [
            { switch: "Rapid", id: "rapid" },
            { number: "Rate", id: "rate", minimum: 0, maximum: 9 },
          ],
        },
      ]),
      ["PS5_DOWN", "PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_CIRCLE"],
    );
});
