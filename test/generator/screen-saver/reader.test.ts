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

test("the stripped script draws the same frames with every screen saver", () => {
  for (const show of ["blank", "text", "status"])
    checkFrames(buildSaverFile({ after: 5, show }), [
      6000,
      500,
      "PS5_DOWN",
      "PS5_DOWN",
      "PS5_CROSS",
    ]);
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

test("moving text moves", () => {
  const zen = startZen(buildSaverFile({ after: 5, show: "text", text: "Hello" }));
  zen.run(6000);
  const first = captureFrame(zen);
  assert.ok(countLitPixels(first) > 0);
  zen.run(800);
  assert.notEqual(findFirstDifference([first], [captureFrame(zen)]), null);
});

test("wrong screen saver settings are refused", () => {
  assert.throws(() => readResolvedMenu(buildSaverFile({ after: 2 })), /5 to 3600/);
  assert.throws(
    () => readResolvedMenu(buildSaverFile({ show: "logo" })),
    /"blank", "text" or "status"/,
  );
  assert.throws(
    () => readResolvedMenu(buildSaverFile({ show: "blank", text: "Hi" })),
    /only shows when the screen saver shows text/,
  );
});
