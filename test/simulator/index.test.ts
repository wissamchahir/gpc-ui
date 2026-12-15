import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createStorage } from "../../src/simulator/index.ts";
import type { Storage, Zen } from "../../src/simulator/index.ts";
import { boot, compileFixture } from "./boot.ts";
import { requireValue } from "../require-value.ts";

const source = readFileSync(new URL("../fixtures/foundations.gpc", import.meta.url), "utf8");

function start(storage?: Storage): Zen {
  const zen = boot(source, { storage });
  zen.step();
  return zen;
}

function openMenu(zen: Zen): void {
  zen.press("PS5_L2");
  zen.tap("PS5_OPTIONS");
  zen.release("PS5_L2");
  zen.run(30);
}

const readSpeed = (zen: Zen): number => {
  const settings = zen.readVariable("setting");
  assert.ok(Array.isArray(settings));
  return requireValue(settings[0]);
};

test("the foundations script compiles without errors", () => {
  compileFixture(source);
});

test("with the menu closed, Speed and Rumble show on TRACE_1 and TRACE_2", () => {
  const zen = start();
  assert.equal(zen.readVariable("is_menu_open"), 0);
  assert.equal(zen.readTrace(1), 50);
  assert.equal(zen.readTrace(2), 1);
  assert.equal(zen.readScreenText().length, 0);
});

test("holding L2 and tapping OPTIONS opens the menu", () => {
  const zen = start();
  zen.tap("PS5_OPTIONS");
  assert.equal(zen.readVariable("is_menu_open"), 0, "OPTIONS alone must not open it");
  openMenu(zen);
  assert.equal(zen.readVariable("is_menu_open"), 1);
  assert.ok(zen.readScreenText().includes("MAIN MENU"));
  assert.deepEqual(zen.warnings, []);
});

test("while the menu is open the game sees no buttons", () => {
  const zen = start();
  openMenu(zen);
  zen.press("PS5_R2");
  zen.press("PS5_CROSS");
  zen.step();
  assert.equal(zen.readOutput("PS5_R2"), 0);
  assert.equal(zen.readOutput("PS5_CROSS"), 0);
});

test("DOWN and CROSS move through the screens, CIRCLE goes back", () => {
  const zen = start();
  openMenu(zen);
  assert.equal(zen.readVariable("_screens_cursor"), 0);
  zen.tap("PS5_DOWN");
  assert.equal(zen.readVariable("_screens_cursor"), 1);
  zen.tap("PS5_CROSS");
  assert.equal(zen.readVariable("_screens_current"), 2);
  assert.ok(zen.readScreenText().includes("ABOUT"));
  assert.ok(zen.readScreenText().includes("gpc-ui foundations"));
  zen.tap("PS5_CIRCLE");
  assert.equal(zen.readVariable("_screens_current"), 0);
  assert.equal(
    zen.readVariable("_screens_cursor"),
    1,
    "going back puts the cursor on the row you left",
  );
  zen.tap("PS5_UP");
  zen.tap("PS5_CROSS");
  assert.equal(zen.readVariable("_screens_current"), 1);
  assert.deepEqual(zen.readScreenText(), ["SETTINGS", "Speed", "50", "Rumble", "ON", "Reset all"]);
});

test("the cursor wraps on a single press but not while a direction repeats", () => {
  const zen = start();
  openMenu(zen);
  zen.tap("PS5_UP");
  assert.equal(zen.readVariable("_screens_cursor"), 1);
  zen.tap("PS5_DOWN");
  assert.equal(zen.readVariable("_screens_cursor"), 0);
  zen.tap("PS5_CROSS");
  zen.press("PS5_DOWN");
  zen.run(3000);
  assert.equal(zen.readVariable("_screens_cursor"), 2, "holding DOWN stops at the last row");
});

test("LEFT and RIGHT change Speed by one per press, kept within its range", () => {
  const zen = start();
  openMenu(zen);
  zen.tap("PS5_CROSS");
  zen.tap("PS5_RIGHT");
  zen.tap("PS5_RIGHT");
  zen.tap("PS5_LEFT");
  assert.equal(readSpeed(zen), 51);
  assert.ok(zen.readScreenText().includes("51"));
});

test("holding RIGHT on Speed raises it faster the longer it is held", () => {
  const zen = start();
  openMenu(zen);
  zen.tap("PS5_CROSS");
  const base = readSpeed(zen);
  zen.press("PS5_RIGHT");
  zen.run(300);
  assert.equal(readSpeed(zen), base + 1, "no repeat before the 400 ms delay");
  const marks: number[] = [];
  for (let index = 0; index < 6; index++) {
    const before = readSpeed(zen);
    zen.run(300);
    marks.push(readSpeed(zen) - before);
  }
  zen.release("PS5_RIGHT");
  const slowMark = requireValue(marks[0]);
  const fastMark = requireValue(marks[5]);
  assert.ok(slowMark >= 2 && slowMark <= 3, `slow repeat gives 2 or 3 per 300 ms, got ${slowMark}`);
  assert.ok(fastMark >= 6, `fast repeat gives about 7 per 300 ms, got ${fastMark}`);
  assert.ok(fastMark > slowMark);
  zen.press("PS5_RIGHT");
  zen.run(5000);
  assert.equal(readSpeed(zen), 100, "stops at the highest value");
});

test("the Rumble toggle and Reset all work", () => {
  const zen = start();
  openMenu(zen);
  zen.tap("PS5_CROSS");
  zen.tap("PS5_DOWN");
  zen.tap("PS5_CROSS");
  assert.deepEqual(zen.readVariable("setting"), [50, 0]);
  assert.ok(zen.readScreenText().includes("OFF"));
  zen.tap("PS5_RIGHT");
  assert.deepEqual(zen.readVariable("setting"), [50, 1]);
  zen.tap("PS5_UP");
  zen.tap("PS5_RIGHT");
  zen.tap("PS5_DOWN");
  zen.tap("PS5_DOWN");
  zen.tap("PS5_CROSS");
  assert.deepEqual(zen.readVariable("setting"), [50, 1]);
});

test("closing with OPTIONS saves, and a new Zen with the same storage loads it", () => {
  const storage = createStorage();
  const zen = start(storage);
  openMenu(zen);
  zen.tap("PS5_CROSS");
  for (let index = 0; index < 7; index++) zen.tap("PS5_RIGHT");
  zen.tap("PS5_DOWN");
  zen.tap("PS5_CROSS");
  assert.equal(zen.readVariable("_save_has_unsaved_changes"), 1);
  assert.equal(storage.spvar.size, 0, "nothing is written while editing");
  zen.tap("PS5_OPTIONS");
  assert.equal(zen.readVariable("is_menu_open"), 0);
  assert.equal(zen.readVariable("_save_has_unsaved_changes"), 0);
  assert.ok(storage.spvar.size > 0);
  zen.run(50);
  assert.equal(zen.readTrace(1), 57);
  assert.equal(zen.readTrace(2), 0);
  assert.equal(zen.readScreenText().length, 0, "the screen is cleared on close");

  const again = start(storage);
  assert.equal(again.readTrace(1), 57);
  assert.equal(again.readTrace(2), 0);

  const fresh = start();
  assert.equal(fresh.readTrace(1), 50);
});

test("closing without a change writes nothing", () => {
  const storage = createStorage();
  const zen = start(storage);
  openMenu(zen);
  zen.tap("PS5_OPTIONS");
  assert.equal(storage.spvar.size, 0);
});

test("a save from another script is ignored and settings stay at their defaults", () => {
  const storage = createStorage();
  storage.spvar.set(1, 12345);
  storage.spvar.set(2, 99);
  const zen = start(storage);
  assert.equal(zen.readTrace(1), 50);
  assert.equal(zen.readTrace(2), 1);
});

test("CIRCLE on the first screen closes, and the held button stays hidden from the game", () => {
  const zen = start();
  openMenu(zen);
  zen.press("PS5_CIRCLE");
  zen.run(100);
  assert.equal(zen.readVariable("is_menu_open"), 0);
  assert.equal(zen.readOutput("PS5_CIRCLE"), 0, "still held, still hidden");
  zen.release("PS5_CIRCLE");
  zen.run(30);
  zen.press("PS5_CIRCLE");
  zen.step();
  assert.equal(zen.readOutput("PS5_CIRCLE"), 100);
});

test("buttons reach the game normally while the menu is closed", () => {
  const zen = start();
  zen.press("PS5_CROSS");
  zen.press("PS5_R2");
  zen.step();
  assert.equal(zen.readOutput("PS5_CROSS"), 100);
  assert.equal(zen.readOutput("PS5_R2"), 100);
});

test("the menu draws only the lit pixels it should: a white title bar and one highlighted row", () => {
  const zen = start();
  openMenu(zen);
  const sumRowPixels = (row: number): number =>
    zen.oled.slice(row * 128, row * 128 + 128).reduce((total, pixel) => total + pixel, 0);
  assert.ok(sumRowPixels(0) > 100 && sumRowPixels(10) > 100, "title bar");
  assert.equal(sumRowPixels(11), 0, "gap under the title bar");
  assert.ok(sumRowPixels(12) === 128 && sumRowPixels(23) === 128, "highlighted first row");
  assert.ok(sumRowPixels(30) < 60, "unselected rows are mostly dark");
  assert.deepEqual(zen.warnings, []);
});
