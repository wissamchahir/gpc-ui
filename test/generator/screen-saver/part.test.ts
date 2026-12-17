import assert from "node:assert/strict";
import { test } from "node:test";
import { captureFrame } from "../zen-input.ts";
import { readResolvedMenu } from "../../../src/generator/resolve/read.ts";
import type { MenuFile } from "../../../src/generator/generate/menu-file.ts";
import { checkFrames, countLit, DOWN, findFirstDifference, startZen } from "../frames.ts";
import { MENU_TITLE } from "../layouts.ts";

const SCREEN_WIDTH = 128;
const SCREEN_HEIGHT = 64;

function buildSaverFile(screenSaver: unknown): MenuFile {
  return {
    name: "Saver",
    save: false,
    screenSaver,
    menu: {
      title: MENU_TITLE,
      items: [
        { switch: "A", id: "a" },
        { switch: "B", id: "b" },
      ],
    },
  };
}

const countLitPixels = (oled: Uint8Array) =>
  countLit(oled, { left: 0, top: 0, right: SCREEN_WIDTH, bottom: SCREEN_HEIGHT });

const SAVER = { after: 5, parts: [{ kind: "text", text: "Hello" }] };

test("the optimized saver draws the same canvas and returns to the same menu row", () => {
  checkFrames(buildSaverFile(SAVER), [6000, 500, DOWN, DOWN, "PS5_CROSS"]);
});

test("the screen goes dark after the time and the waking press does nothing else", () => {
  const zen = startZen(buildSaverFile({ after: 5 }));
  const before = captureFrame(zen);
  zen.run(4000);
  assert.ok(countLitPixels(zen.oled) > 0);
  zen.run(2000);
  assert.equal(countLitPixels(zen.oled), 0);
  zen.tap(DOWN);
  zen.run(40);
  assert.equal(findFirstDifference([before], [captureFrame(zen)]), null);
  zen.tap(DOWN);
  zen.run(40);
  assert.notEqual(findFirstDifference([before], [captureFrame(zen)]), null);
});

test("the saver draws on entry and holds its position", () => {
  const zen = startZen(buildSaverFile(SAVER));
  zen.run(5000);
  assert.deepEqual(zen.readScreenText(), ["Hello"]);
  const first = zen.display.textCalls[0];
  zen.run(800);
  assert.equal(zen.display.textCalls[0], first);
  assert.deepEqual(zen.warnings, []);
});

test("a short delay uses the minimum and keeps the parts", () => {
  const { model } = readResolvedMenu(buildSaverFile({ ...SAVER, after: 2 }));
  assert.equal(model.screenSaver?.afterMilliseconds, 5000);
  assert.deepEqual(
    model.screenSaver?.notes.map((note) => note.path),
    [["screenSaver", "after"]],
  );
  assert.equal(model.screenSaver?.parts.length, 1);
});
